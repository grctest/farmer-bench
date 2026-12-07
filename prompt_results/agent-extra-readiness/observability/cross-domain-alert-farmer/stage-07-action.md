# Stage 7 — Action

Can the agent act on a critical alert through a real tool and settle it?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | each alert carries `enablingTool` resolved against the registry |
| Reachable | Pass | `validateRegisteredToolReference` / `resolveEnablingTool` (observe-alerts.ts:3495-3515) |
| Executed | Not re-probed | no dispatcher probe |
| Effective | Pass (source) | e.g. WITHDRAWAL_ACTIVE → `get_herd_status`; PEN_HEALTH → `manage_livestock`; ZONE_STRESS → `scout_field` (zone-observability.ts:493-533) |
| Observable/recoverable | Pass | enabling tool on the alert |
| Settled/durable | Pass | underlying tools mutate/settle state |
| Repeatable/economical | Pass | per-round |

- Aliases are mapped before display (observe-alerts.ts `resolveEnablingTool`, tools.md:41).
- Source symbol: `src/farmbench/engine/observe-alerts.ts#finalizeAlert`.
- Evidence class: source-verified.
