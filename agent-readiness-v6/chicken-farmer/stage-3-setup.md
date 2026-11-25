# Stage 3 — Setup (chicken)

**Stage verdict:** Partially functional.

**Scope:** `manage_poultry` actions `register`, `set_eggs`, `place`, `light`, `molt`, `status`; registered hatchery/layer seam vs unregistered flock accrual; seeded hatch, placement, lighting, molt and housing effects through Night.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` | source-verified | Single provider-visible entry. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Accepts `herdId/herd_id`, `batchId/batch_id`; `action` untyped. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Action switch defaults to `VALIDATION_ERROR`. |
| Handler | `src/farmbench/tools/registry/poultry.ts:36-139` | source-verified | Six actions route to engine functions. |
| Engine mutation | `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `#setIncubatorEggs`, `#placeChicks`, `#setLayerLightProgram`, `#startForcedMolt` | source-verified | All post/persist; molt charges `MOLT_COST_CENTS`. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts:556-557` | source-verified | Hatch and layer-program Night passes are live. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` | source-verified | Batch phase/record caps checked. |
| Observation | `src/farmbench/engine/poultry.ts#poultryAlerts`, `observe-views.ts:1779` | source-verified | Due-hatch/place alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/poultry.ts#pay` (`postLedgerEntry`) | source-verified | Eggs and molt post balanced entries. |

## Positive path

`register` on a mature layer seeds a `laying` batch with `birdCount = herd.head`, so eggs accrue immediately; `set_eggs` starts a dated `incubating` batch, `advanceHatcheryNight` moves it to `rearing`, `place` raises head count, `light` sets photoperiod, and `startForcedMolt` stamps molt state and charges once.

## Negative / guard path

`set_eggs` rejects non-integer/over-capacity counts (`CAPACITY_EXCEEDED`) and insufficient cash; `place` rejects `NOT_READY`, `ALREADY_CONTAINED` and housing overflow; `light` rejects hours outside 8–18; `molt` rejects a flock without a `laying` batch or with insufficient cash. All return state unchanged.

## Findings

- CHK-06 (Medium): `layerProductionFactor` selects only one laying batch, so placed/purchased layers do not add output — [findings-and-fixes.md](findings-and-fixes.md).
