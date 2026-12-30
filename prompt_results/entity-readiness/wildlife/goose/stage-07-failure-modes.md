# Stage 7 — Failure modes and recovery

## Scope

Enumerate an out-of-season sighting, a stale observation, the four-control cap, insufficient cash, habituation and a duplicate control. Verify each rejection is specific, non-destructive and recoverable.

## Stage verdict

**Partially functional.** Every listed condition is handled without corruption, and the main rejection codes are specific and non-destructive. Gaps: missing required-arg declarations produce misleading `UNKNOWN_FIELD`/`UNKNOWN_PRODUCT`; the install `INSUFFICIENT_FUNDS` rejection does not name the recovery tool; the four-control cap has no recovery hint; and a stale sighting is not a rejection — it silently routes the install guard to hidden pressure (WLD-GOOSE-02).

## Failure-mode matrix

| Condition | Observed path | Result code | State intact? | Recovery | Evidence |
|---|---|---|---|---|---|
| Out-of-season sighting (unseamed field, all-zero draw) | `scout_wildlife` → `wildlifeObservation` returns all zeros → `recordWildlifeObservation` returns `recorded:false` | `NO_WILDLIFE_OBSERVATION` | yes; no fee, no seam | `plant_field` (host crop) then re-scout | source-verified |
| Out-of-season sighting (seamed field) | all-zero values recorded, fee charged, `damageModelActivated: false` | `OK` (no rejection) | yes; prior records kept | normal; zero values harmlessly recorded | source-verified |
| Stale observation (> 30 days) | `observedWildlifePressureStatus` returns `pressure:null`, `stale:true`; alerts skipped | `OK` (read) | yes | re-scout; status does not name the tool | source-verified |
| Four active controls | `installWildlifeControl` filters active, `controls.length >= 4` | `RECORD_CAP_EXCEEDED` | yes; no ledger | wait for expiry; no hint in payload | source-verified |
| Insufficient cash (scout) | pre-check in `scout_wildlife` | `INSUFFICIENT_FUNDS` | yes | `enablingTool: borrow_operating_line`, plus required/cash cents | source-verified |
| Insufficient cash (install) | pre-check in `installWildlifeControl` | `INSUFFICIENT_FUNDS` | yes | only `{fieldId, controlId}`; no enabling tool | source-verified |
| Habituation | `controlEfficacy` decays each day (`0.009/day` repellent) | n/a (not a rejection) | yes | reinstall after expiry (duplicate only refused while active) | source-verified |
| Duplicate active control | `installWildlifeControl` checks active same id | `DUPLICATE_CONTROL` | yes; no ledger | choose a different control or wait for expiry | source-verified |
| Unknown field | `UNKNOWN_FIELD` | `UNKNOWN_FIELD` | yes | correct fieldId | source-verified |
| Unknown product / control | `UNKNOWN_PRODUCT` | `UNKNOWN_PRODUCT` | yes | uses the catalogue; no allowed list in payload | source-verified |
| Missing `fieldId` / `controlId` | no `REQUIRED_TOOL_ARGS` entry; handler sees `undefined` | `UNKNOWN_FIELD` / `UNKNOWN_PRODUCT` | yes | agent must infer | source-verified (WLD-GOOSE-05) |
| `enforcePayback:false` | schema accepts; handler ignores | `OK` with no echo | yes | use `advisoryOnly` | source-verified (WLD-GOOSE-04) |
| Three identical failures | dispatcher failure counter | `LIMIT_REACHED` (phase lock) | yes | clears next phase | source-verified (`dispatcher.ts` lines 1368, 1740) |

## Complete trace

- **Public tools.** `scout_wildlife` (order 91.1), `install_wildlife_control` (91.2), `get_wildlife_status` (91.3) in `src/farmbench/tools/registry/wildlife.ts`.
- **Validation / normalization.** `invokeTool` (`src/farmbench/runner/dispatcher.ts`, line 961) → `normalizeToolArgKeys` (`tools/registry-types.ts`, line 354) → `validateToolArgs` (`runner/tool-validation.ts`, line 252), then the handler. The three wildlife tools have no required-argument contract in `REQUIRED_TOOL_ARGS` (`tools/registry.ts`, line 505).
- **Engine rejections are pre-mutation.** Every rejection returns the original `state`; the ledger is only posted after the checks pass.
- **Scheduler/Night.** No rejection path lives in the tick; habituation/expiry are derived on read. The community complaint caller uses only fresh observations.
- **Observation / recovery hints.** `wildlifeAlerts` and the catalogue name `install_wildlife_control` / `scout_wildlife`; the field observation names `get_wildlife_status`; the scout insufficient-cash rejection names `borrow_operating_line`. The install insufficient-cash and cap rejections do not name a next tool.
- **Ledger / NAV.** No rejection posts or reverses anything; the cost ledger entry is created in the accepted branch only.

## Notes

- `NO_WILDLIFE_OBSERVATION` is not in `ACCEPTED_TOOL_RESULT_CODES` (`tools/registry-types.ts`, line 115), so three identical zero-scout attempts on the same unseamed field would trip the dispatcher three-strike lock. The first call is harmless and non-destructive; the lock clears at the next phase.
- The stale-sighting path is the most concerning failure: `installWildlifeControl` falls back to `wildlifePressure(...)` when the sighting is stale (wildlife.ts lines 782–793), so the payback gate is evaluated on hidden truth rather than on the stale/noisy agent evidence.
