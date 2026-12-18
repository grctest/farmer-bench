# Stage 5 — Cross-season persistence

Verdict: **fully functional** (source-derived; not runtime-probed). Evidence
class: **source-verified**. A source-only two-season consequence is described;
no fixed-seed run was executed.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed (E) | pass | Year rollover keeps the same `fields[]` objects; no reset key. |
| Reachable (R) | pass | Grow/control paths act on persisted field state every tick. |
| Executed (X) | pass | `advancePhase` increments `yearIndex` only; systems keep writing fields. |
| Effective (F) | pass | Carryover and resistance persist beside the seedbank and gate next-season actions. |
| Observable/recoverable (O) | pass | `weedRisk` and `weedManagementAlerts` read persisted state in any year. |
| Settled/durable (S) | pass | 0..1 invariant survives year boundary; resistance rebuilt from work orders. |
| Repeatable/economical (P) | not verifiable | stage 8. |

## Evidence matrix

| Claim | Exact symbol / path | Evidence class |
|---|---|---|
| Year boundary does not reset fields | `engine/clock.ts#advancePhase` L118–130 (`yearIndex+1, day 1, morning`) — no field-state clearing | source-verified |
| Seedbank written every tick incl. night | `engine/agronomy.ts#createAgronomySystem` L1481/L1571 | source-verified |
| Carryover persists and decays | `agronomy.ts` L1493–1497; `engine/soil.ts#decayHerbicideCarryover` L1338–1354; `engine/crop-completion.ts` L856 (planting fitness drag) | source-verified |
| Resistance rebuilt from completed orders across year boundary | `agronomy.ts#fieldMoaResistance` L630–675 (prior-year loop resets streak at year change) | source-verified |
| Per-pass resistance stamp persists | `engine/application-constraints.ts#RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS` L1816, `#resistanceStampAfterPass` L1818+; stamped in `crop-operations.ts` L1703–1704 | source-verified |
| Planting seeds next weed flush | `engine/crop-completion.ts#applyPlantCompletion` L1234–1249 (+0.05 when tender cleanout unverified) | source-verified |
| Cover/residue credit reduces bank | `engine/crop-operations.ts#applyFieldOperationCompletion` L1517–1519 (`residueFateWeedSeedbankFactor` 0.85 default) | source-verified |
| State invariant per tick | `engine/state/invariants.ts#assertFieldChemicalState` L701–719 | source-verified |

## Complete trace

- **Public tool/action + schema:** no season-reset action; the agent reads
  persisted state via `get_field_status` (`weedRisk`) and acts via
  `start_work_order`/`activate_work_order`/`scout_field` in any year.
- **Registration/availability predicate:** unchanged across years —
  `availableToolsForState` depends on phase/domain/cash/resources, not on
  `yearIndex`.
- **Handler / engine mutation:** fields survive `advancePhase`; each new year's
  ticks keep calling `advanceWeedSeedbank`, `decayHerbicideCarryover`, and
  `fieldMoaResistance`. Planting completion can add `+0.05` to the bank; cover
  termination/residue can multiply it by the `residueFateWeedSeedbankFactor`.
- **Scheduler/Night caller:** `engine/tick.ts#runTick` runs the standard systems
  on the new year's clock; no special year-1 branch touches the seedbank.
- **Persisted state/invariants:** `field.weedSeedbank`, `field.herbicideCarryover`,
  work-order history, and `field.cropQuality.weedResistance` stamps persist;
  `assertFieldChemicalState` runs on the first tick of the new year too.
- **Observation/alert:** `weedManagementAlerts`/`weedRisk` in the new year read
  the carried-over value; `fieldMoaResistance` rebuilds resistance from prior
  and current work orders with the streak reset at year boundaries.
- **Ledger/NAV settlement:** charges are order-keyed (`weed-pass-order:<id>`),
  so a prior year's charge cannot be re-posted in the new year; weed-related
  yield loss continues through `soilMemoryYieldFactor`.
- **Second-season consequence (source-derived, not probed):** an escaped season
  leaves a larger bank → `weedStageFromSeedbank` may reach `medium`/`large` →
  mechanical control is rejected (`WEED_TOO_LARGE_FOR_MECHANICAL`) and the agent
  must switch to chemical control; repeated same-mode spray raises
  `fieldMoaResistance` and trips resistance gates. Conversely, a controlled plus
  cover-cropped season lowers the bank and its yield drag.
- **Exact source symbol:** `engine/clock.ts#advancePhase`,
  `engine/agronomy.ts#fieldMoaResistance`,
  `engine/crop-completion.ts#applyPlantCompletion`,
  `engine/crop-operations.ts#applyFieldOperationCompletion`.
