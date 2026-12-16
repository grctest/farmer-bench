# Stage 1 - Orientation (machinery status, shop due/status, observation)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_shop` is one entry in `src/farmbench/tools/registry/shop.ts#shopToolEntries` (domain `machinery`, phase `M/A/E`); `get_machinery_status` is in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`. |
| Reachable | pass | No opening-state prerequisite; `action=due|status` are read-only. |
| Executed | pass | `due` returns `maintenanceDue(state)` with `dueInEngineHours`, `dueDate`, `enablingTool`; `status` returns parts, jobs, bayHours and `bayCapacitySource`. |
| Effective | pass | `src/farmbench/engine/shop.ts#maintenanceDue` reads the same hour/500-km clocks the scheduler uses (`machineHoursUntilService`); infrastructure rows carry `dueDay` from persisted assets. |
| Observable / recoverable | pass | `shopAlerts` maps overdue service and ready/stalled jobs with `enablingTool: 'manage_shop'`. |
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic; no cost. |

## Trace

- Tool/action and schema: `manage_shop {action:'due'|'status'}` (plus mutation actions in later stages).
- Registration/availability: `shopToolEntries`; `availableToolsForState` imposes no extra predicate.
- Handler: `invoke` cases `due` and `status`.
- Engine reads: `src/farmbench/engine/shop.ts#maintenanceDue`, `#shopAlerts`, `#shopFor`.
- Night caller: none (read).
- Persisted state/invariants: reads `state.extendedSystems.shop`; validated by `src/farmbench/engine/state/invariants-extra.ts#assertShopState`.
- Observation/alert: `shopAlerts` + `get_observation` machinery slices.
- Ledger/NAV: none.
- Exact symbols: `shopToolEntries`, `maintenanceDue`, `shopAlerts`, `shopFor`, `assertShopState`.

## Notes

No defect found in this stage.
