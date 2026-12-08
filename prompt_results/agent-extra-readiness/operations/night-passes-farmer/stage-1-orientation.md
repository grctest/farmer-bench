# Stage 1: Orientation

Does the agent see the registered standing rules and their kinds before Night?

**Verdict: Partially functional.** Assets and power are visible; the rules themselves are not.

| Trace field | Evidence |
|---|---|
| Tool/schema | `get_automation_status` (`src/farmbench/tools/registry/operations.ts:736-777`) |
| Registration/availability | tool action `get_automation_status`, phase `*` |
| Handler | returns assets, profiles, load, backup, labour, service, condition alerts, security |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | n/a |
| Persisted state/invariants | `state.automation.rules` (`advanced-systems-state.ts:405-408`) is not included in the result |
| Observation/alert | The observation exposes automation only as `{ loadKw, withinBackup }` (`observe-views.ts:1586-1588`; moved from `observe.ts`) |
| Ledger/NAV | n/a |
| Source symbol | `src/farmbench/tools/registry/operations.ts#get_automation_status` |
| Evidence class | source-verified |

The agent can create rules with `set_automation` and read the asset fleet, but there is no read surface that lists the enabled rules, their kinds, bindings or trigger values after creation. It cannot confirm what will run at Night. Recorded as FB-08-01 (Medium).
