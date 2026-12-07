# Stage 7 — Action

After an early wake, can the agent resolve the alert through a real tool and settle it?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | wake alerts carry enabling tools via `buildZoneAlerts` guidance (zone-observability.ts:493-533) |
| Reachable | Pass | `get_herd_status`, `manage_livestock`, `scout_field`, `get_zone_detail` |
| Executed | Not re-probed | no dispatcher probe |
| Effective | Pass (source) | e.g. treat clears withdrawal/health; scout+treat reduces stress |
| Observable/recoverable | Pass | alert id in wake reason; enabling tool on the alert |
| Settled/durable | Pass | tools mutate/settle state |
| Repeatable/economical | Pass | per event |

- The wake reason gives `alertIds`, and the corresponding observation alert gives `enablingTool`, so the agent can map wake → action.
- Source symbol: `src/farmbench/engine/zone-observability.ts#zoneAlertGuidance`.
- Evidence class: source-verified.
