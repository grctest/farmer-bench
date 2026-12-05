# Stage 1 — Orientation (79)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `get_security_status` phase `*`, readOnly, domain operations (`tools/registry/farm-security.ts:119-138`); `get_observation`, `get_automation_status`, `get_power_status` exist (`tools/registry/observe.ts:314`, `tools/registry/operations.ts:972,1061`) |
| Registration | `farmSecurityToolEntries` spread into `TOOL_REGISTRY` (`tools/registry.ts:181`); unique-name construction throws on duplicates (`registry.ts:641-650`) — no shadow registration possible without load failure |
| Handler | `get_security_status` → `securityStatusView(state, siteId?)` (`farm-security.ts:507-557`) |
| Mutation | none (read-only) |
| Night caller | n/a; alerts projected every observation via `securityAlerts` spread (`engine/observe-views.ts:3392`) |
| State | reads `extendedSystems.security`, automation assets, power |
| Observation | controls w/ coverage/power/daysRemaining, open alarms, factor, exposure, failed perimeter ids, patrolDaysRemaining, cameras (`farm-security.ts:537-556`) |
| Ledger/NAV | none |
| File:symbol | `engine/farm-security.ts#securityStatusView`, `#securityAlerts` |
| Verdict | Pass with friction: without `siteId`, `patrolDaysRemaining` uses the farm-wide last patrol (`:528-536`) while `theftDeterrenceFactor(state)` excludes patrol entirely (`:498-500`) — the two readouts disagree (see stage 5). |

Trace: `TOOL_REGISTRY` → `providerVisibleTools` (non-placeholder, `registry.ts:771-773`) → `availableToolsForState` phase filter (`registry.ts:745-764`, `*` = all phases) → `validateToolArgs` (`runner/tool-validation.ts:106-157`, generated broad schema, no required args for this tool) → `invokeTool` (`runner/dispatcher.ts:967+`, idempotency cache `:1007-1011`) → handler → `securityStatusView`.
