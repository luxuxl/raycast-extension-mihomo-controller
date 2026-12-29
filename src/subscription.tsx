import { Action, ActionPanel, Form, Icon, Toast, showToast } from "@raycast/api";
import { useEffect, useRef, useState } from "react";
import { errorMessage } from "./api";
import { getSubscriptionConfigUrl, MIHOMO_CONFIG_PATH, saveSubscriptionConfigUrl } from "./subscription-config";

export default function Subscription() {
  const [url, setUrl] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  useEffect(() => {
    let active = true;
    getSubscriptionConfigUrl()
      .then((saved) => {
        if (active) setUrl(saved);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const savedUrl = url.trim();
      await saveSubscriptionConfigUrl(savedUrl);
      setUrl(savedUrl);
      await showToast({
        style: Toast.Style.Success,
        title: "Config saved",
        message: "Downloaded config.yaml and reloaded Mihomo",
      });
    } catch (e) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to update config",
        message: errorMessage(e),
      });
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  if (!loaded) {
    return <Form isLoading />;
  }

  return (
    <Form
      isLoading={saving}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Save"
            icon={Icon.Checkmark}
            shortcut={{ modifiers: ["cmd"], key: "return" }}
            onSubmit={save}
          />
        </ActionPanel>
      }
    >
      <Form.Description title="Config file" text={MIHOMO_CONFIG_PATH} />
      <Form.TextField
        id="url"
        title="Config URL"
        value={url}
        onChange={setUrl}
        info="Downloads the full config.yaml from this URL, saves it to the local config path, then reloads Mihomo (Cmd+Enter)"
      />
    </Form>
  );
}
