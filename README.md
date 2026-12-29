# Mihomo Controller

Control [Mihomo](https://github.com/MetaCubeX/mihomo) (formerly Clash Meta) from Raycast: browse proxy groups, switch nodes, watch live traffic, inspect and close connections, and toggle Rule / Global / Direct mode.

## Requirements

A running Mihomo (or Clash-compatible) core with `external-controller` enabled, e.g.:

```yaml
external-controller: 127.0.0.1:9090
secret: "your-secret"   # optional
```

## Configuration

- **API Host** — controller address, defaults to `http://127.0.0.1:9090`
- **API Secret** — the `secret` from your config; leave empty if unset
- **Sync System Proxy** — on by default: switching to Rule or Global turns the macOS system HTTP/HTTPS/SOCKS proxy on (`127.0.0.1:<mixed-port>`). Switching to Direct leaves the system proxy unchanged. The active network service is detected automatically.

## Commands

- **Proxy Groups** — list groups, drill in to switch the active node
- **Connections** — live total up/down speed and cumulative totals at the top, followed by active connections (close one or all)
- **Rules** — browse routing rules with type, payload, target proxy and hit counts; searchable and copyable
- **Subscription** — enter the remote config URL (e.g. Sub-Store `/api/file/...`); press Save (⌘↵) to download the full `config.yaml` (cache-busted), write it to `~/.config/mihomo/config.yaml`, and reload Mihomo
- **Switch Mode** — change between Rule / Global / Direct; Rule and Global turn on the system proxy automatically
- **Settings** — configure API host, API secret and the system proxy auto-sync switch in-app (stored locally, takes precedence over extension preferences)

## Development

```bash
npm install
npm run dev      # hot reload in Raycast
npm run build    # distribution build
npm run lint
```
