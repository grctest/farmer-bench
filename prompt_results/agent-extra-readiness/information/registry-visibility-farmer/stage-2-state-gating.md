# Stage 2 — State gating

Does `availableToolsForState` filter by phase and farm state without hiding callable tools?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Filters by `available(state)` predicate | `src/farmbench/tools/registry.ts:755-770` | source-verified |
| Filters by prerequisite domains | `:757-762` | source-verified |
| Hides external-labor tools when disabled | `:763-765` | source-verified |
| Herd-gates nine livestock tools | `:734-744`, `:766-769` | source-verified |
| `get_info_network` has no `available` predicate | `src/farmbench/tools/registry/observe.ts:1521-1536` | source-verified |
| `scout_field_visit` has no `available` predicate | `src/farmbench/tools/registry/info-economy.ts:589-596` | source-verified |
| Neither is livestock-only | names absent from `LIVESTOCK_ONLY_TOOLS` (`registry.ts:734-744`) | source-verified |

## Trace

- Tool/schema: registry filter.
- Registration/availability: `availableToolsForState(state, phase)`.
- Handler: none; pure filter.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads `FarmState`.
- Observation/alert: determines the advertised list.
- Ledger/NAV: none.
- Source symbol: `src/farmbench/tools/registry.ts#availableToolsForState`.
- Evidence class: source-verified.

## Result

Pass. No gate hides the two information tools in any phase.
