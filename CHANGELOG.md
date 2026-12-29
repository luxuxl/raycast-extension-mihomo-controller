# Mihomo Controller Changelog

## [Initial Release] - {PR_MERGE_DATE}

- Proxy Groups: browse all selectable proxy groups and switch nodes instantly
- Connections: live traffic (real-time total up/down over the `/traffic` WebSocket) at the top, active connection list with null-safe handling for Mihomo's empty-list behavior, close one or all connections
- Rules: browse routing rules with type, payload, target proxy and hit counts
- Subscription: remember the remote config URL and download the full `config.yaml` (cache-busted) on Save (⌘↵), then reload Mihomo
- Switch Mode: toggle Rule / Global / Direct
