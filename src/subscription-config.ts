import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalStorage } from "@raycast/api";
import { parseDocument } from "yaml";
import { api, LONG_REQUEST_TIMEOUT_MS } from "./api";

export const MIHOMO_CONFIG_PATH =
  process.env.MIHOMO_CONFIG_PATH || path.join(os.homedir(), ".config", "mihomo", "config.yaml");

const CONFIG_URL_KEY = "subscriptionConfigUrl";
const REFRESH_QUERY_PARAM = "_mihomo_refresh";

interface MihomoConfig {
  mode?: string;
}

function parseConfig(text: string) {
  const doc = parseDocument(text);
  if (doc.errors.length > 0) {
    throw new Error(`Failed to parse ${MIHOMO_CONFIG_PATH}: ${doc.errors[0].message}`);
  }
  return doc;
}

export async function getSubscriptionConfigUrl(): Promise<string> {
  const stored = await LocalStorage.getItem<string>(CONFIG_URL_KEY);
  return typeof stored === "string" ? stored.trim() : "";
}

async function setSubscriptionConfigUrl(url: string): Promise<void> {
  await LocalStorage.setItem(CONFIG_URL_KEY, url);
}

function validateHttpUrl(rawUrl: string): string {
  const url = rawUrl.trim();
  if (!url) throw new Error("Subscription URL is required");
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid subscription URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Subscription URL must start with http:// or https://");
  }
  return url;
}

async function fetchConfigContent(url: string): Promise<string> {
  const target = new URL(url);
  target.searchParams.set(REFRESH_QUERY_PARAM, String(Date.now()));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LONG_REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(target.toString(), {
      headers: {
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Accept: "*/*",
      },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`Failed to fetch config (HTTP ${res.status})`);
    const body = await res.text();
    const doc = parseDocument(body);
    if (doc.errors.length > 0) {
      throw new Error(`Fetched config is not valid YAML: ${doc.errors[0].message}`);
    }
    const data = doc.toJS();
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      throw new Error("Fetched config is not a valid Mihomo YAML object");
    }
    return body.endsWith("\n") ? body : `${body}\n`;
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new Error(`Config fetch timed out after ${LONG_REQUEST_TIMEOUT_MS} ms`);
    }
    if (e instanceof Error && (e.message.startsWith("Failed to fetch") || e.message.startsWith("Fetched config"))) {
      throw e;
    }
    throw new Error(`Cannot fetch subscription URL: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    clearTimeout(timer);
  }
}

async function writeFileAtomically(targetPath: string, content: string): Promise<void> {
  await mkdir(path.dirname(targetPath), { recursive: true });
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  try {
    await writeFile(tmpPath, content, "utf8");
    await rename(tmpPath, targetPath);
  } catch (e) {
    await rm(tmpPath, { force: true }).catch(() => {});
    throw e;
  }
}

export async function saveSubscriptionConfigUrl(rawUrl: string): Promise<void> {
  const url = validateHttpUrl(rawUrl);

  const [previousConfig, runningConfig] = await Promise.all([
    readFile(MIHOMO_CONFIG_PATH, "utf8").catch(() => undefined),
    api<MihomoConfig>("/configs").catch(() => undefined),
  ]);
  let previousMode = runningConfig?.mode;
  if (!previousMode && previousConfig) {
    try {
      previousMode = (parseConfig(previousConfig).toJS() as MihomoConfig).mode;
    } catch {
      // mode restoration is best-effort
    }
  }

  const freshContent = await fetchConfigContent(url);
  await writeFileAtomically(MIHOMO_CONFIG_PATH, freshContent);

  try {
    await api(
      "/configs?force=true",
      { method: "PUT", body: JSON.stringify({ path: MIHOMO_CONFIG_PATH }) },
      LONG_REQUEST_TIMEOUT_MS,
    );
    if (previousMode) {
      await api("/configs", { method: "PATCH", body: JSON.stringify({ mode: previousMode }) }).catch(() => {});
    }
    await setSubscriptionConfigUrl(url);
  } catch (e) {
    if (previousConfig !== undefined) {
      await writeFileAtomically(MIHOMO_CONFIG_PATH, previousConfig).catch(() => {});
    } else {
      await rm(MIHOMO_CONFIG_PATH, { force: true }).catch(() => {});
    }
    await api(
      "/configs?force=true",
      { method: "PUT", body: JSON.stringify({ path: MIHOMO_CONFIG_PATH }) },
      LONG_REQUEST_TIMEOUT_MS,
    ).catch(() => {});
    if (previousMode) {
      await api("/configs", { method: "PATCH", body: JSON.stringify({ mode: previousMode }) }).catch(() => {});
    }
    throw e;
  }
}
