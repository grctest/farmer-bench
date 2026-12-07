# Stage 7 — Action

Can the agent act on a zone alert through a real tool and settle it?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `enablingTool` on each zone alert (zone-observability.ts:493-533) |
| Reachable | Pass | validated against the registry (`validateRegisteredToolReference`) |
| Executed | Not re-probed | no dispatcher probe |
| Effective | Pass (source) | scout/treat/manage tools mutate state |
| Observable/recoverable | Pass | `requires` + enabling tool |
| Settled/durable | Pass | underlying tools settle |
| Repeatable/economical | Pass | per event |

- ZONE_STRESS → `scout_field`; PEN_HEALTH → `manage_livestock`; WITHDRAWAL → `get_herd_status`; ZONE_COMPLETE/FLOWER → `get_zone_detail`.
- A renamed tool cannot become a dead end because `zoneAlertGuidance` validates the reference (zone-observability.ts:522-533).
- Source symbol: `src/farmbench/engine/zone-observability.ts#zoneAlertGuidance`.
- Evidence class: source-verified.
