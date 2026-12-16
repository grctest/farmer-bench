# Stage 1 - Orientation

Goal: before buying birds, the agent can discover the poultry seam, care-due reasons, housing limits and the next enabling tool.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_herd_status` (foundation read), `manage_poultry` at order 94.93 (single entry, phase `M/A/E`), `get_profit_levers`, `get_observation` | source-verified |
| Reachable | pass | foundation reads are phase `'*'`; `manage_poultry` needs only a herd for mutations and returns `UNKNOWN_HERD` otherwise; `poultryNextActions` is appended to every foundation read result (`src/farmbench/tools/registry/foundation.ts:1297`) | source-verified |
| Executed | pass | `poultryToolEntries` `invoke` switch dispatches `register/set_eggs/place/light/molt/status` (`src/farmbench/tools/registry/poultry.ts:157-275`) | source-verified |
| Effective | pass | `status` projects persisted `poultryCycle` batches, molt count, photoperiod, shell quality and `layerLayMultiplier` from state, not caller labels | source-verified |
| Observable / recoverable | pass | `poultryAlerts` includes due-work and hatch-result alerts; `get_herd_status` publishes care ages, neglect flag and reasons from `careStatus` (lat.md livestock#Herds) | source-verified (symbol), committed-artifact (detail) |
| Settled / durable | n/a | read-only stage | - |

## Trace

- Public tools: `get_herd_status`, `get_observation`, `manage_poultry action=status`, `get_profit_levers`.
- Registration: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` (order 94.93); `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`.
- Handler: `manage_poultry` status branch; `src/farmbench/engine/poultry.ts#poultryAlerts`.
- Engine mutation: none (read).
- Night caller: none for this stage.
- Persisted state: `HerdState.poultryCycle` (batches, incubator capacity, moltCount).
- Invariants: `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState`.
- Observation/alert: `poultryNextActions` merged into the observation tail (`src/farmbench/engine/observe-views.ts:5050`) and published as `observation.poultryNextActions` (`src/farmbench/engine/observe.ts:4480`).
- Ledger/NAV: none.

## Findings

None.
