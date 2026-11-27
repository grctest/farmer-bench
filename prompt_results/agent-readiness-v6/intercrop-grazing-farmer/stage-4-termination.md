# Stage 4: Termination — intercrop-grazing-farmer

## Stage verdict

Not functional for the advertised direct companion path (source-verified blocker); the engine primitive itself is live when called with a bound cover-termination work order.

## Scope

`terminate_intercrop` (`M/A/E`), minimum age, one-time termination, per-cover N credit, residue, forage removal, zoned-field behaviour and year-boundary timestamps — kept distinct from `terminate_crop` work-order cover termination.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry / phase | Single `terminate_intercrop` entry, order 153, phase `M/A/E`, field_work | source-verified |
| Handler precondition | Requires `state.workOrders` entry for the field with `operation === 'terminate_cover'`, non-null `machineId`, status `active`/`reserved`; otherwise `ENABLING_TOOL_REQUIRED` with `enablingTool:'terminate_crop'`, `alternativeTool:'start_work_order'` | source-verified |
| Enabling work-order gate | `createTerminateWorkOrder` returns `NO_CROP` when `field.cropStand === undefined` and `NOT_A_COVER` unless stand is failed or in `COVER_TERMINATION_CROP_IDS = ['cover_mix','alfalfa']` | source-verified |
| Engine mutation | `terminateIntercrop` enforces year-aware age ≥ `INTERCROP_MIN_TERMINATION_AGE_DAYS = 30`, one-time `terminatedYearIndex`, banks `profile.nitrogenCreditKgHa` via `applyNutrients`, adds `0.6 × biomass` residue, zeroes forage | source-verified |
| Work-order side effect | `terminate_cover` completion acts on the crop stand/zones, not on `field.intercrop`; no shared N-credit authority with `terminateIntercrop` | source-verified |
| Dispatcher | Phase lock and idempotent rejection via `invokeToolCore`; no caller-supplied credit argument | source-verified |
| Persisted state / invariant | `terminatedYearIndex`/`terminatedDay` persisted; invariant hub validates intercrop and work-order state | source-verified |
| Observation | `coverTerminationReady` projected in `get_intercrop_status`; the enabling work-order prerequisite is not projected | source-verified |
| Ledger / NAV | `terminateIntercrop` posts no ledger; N moves only through soil/residue value if priced by scoring | source-verified |
| N-credit parity | Standard cover path uses `coverCropNitrogenCredit`; companion path banks profile N directly and skips `cerealRyeImmobilizationPenaltyLbAc` | source-verified |

## Positive path

On a field that already carries a `cover_mix` stand, an activated `terminate_cover` order plus an aged companion lets `terminate_intercrop` bank N and residue once.

## Negative / guard path

For the persona's companion-only field, `terminate_crop` returns `NO_CROP`; for a cash-crop field it returns `NOT_A_COVER`. The required bound order therefore never exists and `terminate_intercrop` always returns `ENABLING_TOOL_REQUIRED` (**C-60-1**). Early-age and repeat termination return `PRECONDITION_FAILED`.

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries (order 153)
- src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder#terminationAllowedForStand#coverTerminationEligible#COVER_TERMINATION_CROP_IDS
- src/farmbench/engine/intercropping.ts#terminateIntercrop#coverTerminationReady#INTERCROP_MIN_TERMINATION_AGE_DAYS#INTERCROP_PROFILES
- src/farmbench/engine/soil.ts#coverCropNitrogenCredit
- src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc

## Evidence labels

**source-verified** for all rows; prior v6 report is **historical** and described this as a direct path. No **runtime-probed** claim.

## Stage-specific findings

- **C-60-1 (Critical):** unreachable enabling work order blocks the entire termination stage.
- **L-60-4 (Low):** companion rye N credit does not compose with the published immobilization penalty.
