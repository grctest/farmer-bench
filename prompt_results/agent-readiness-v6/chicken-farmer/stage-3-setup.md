# Stage 3 - Setup (hatchery and layer program)

**Verdict: Partially functional**

All six `manage_poultry` actions are exposed and executed, and the hatchery/layer-program Night passes have a live caller. But the layer programme is economically dominated by not registering (CHK-01), forced molt never resets the lay curve (CHK-02), purchased restocks never enter the batches (CHK-04), the multi-batch planning feedback is dropped by the tool (CHK-06), and the status readout misreports the live multiplier (CHK-07).

`register` is the optional seam: an unregistered layer flock keeps head-count purchasing and generic egg accrual through `src/farmbench/engine/livestock.ts#updateLivestock`. Registering does not change head-count purchasing; it seeds a laying batch for an already-stocked layer herd, and from then on `layerProductionFactor` multiplies the daily egg accrual.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `manage_poultry` is the only registration and exposes `register, set_eggs, place, light, molt, status`; dispatch is permissive (no `inputSchema`) | source-verified | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` |
| Register opts a layer/broiler herd in, refuses wrong species and a second registration (`WRONG_SPECIES`, `ALREADY_CONTAINED`) | source-verified | `src/farmbench/engine/poultry.ts#registerPoultryCycle` |
| Register seeds a laying batch for a stocked layer herd, backdated by the 126-day rearing window with an `ageOffsetDays` clamp at day 1 | source-verified | `#registerPoultryCycle` (lines 170-201) |
| One `set_eggs` call plans up to 12 batches of <= 500 eggs, charging 120c/egg, and compacts terminal batches first | source-verified (engine) / **tool-surface gap** | `#setIncubatorEggs`; tool handler returns only `{id, eggs}` (`registry/poultry.ts`, lines 172-177) |
| Hatch resolves after 21 days with 0.85 fertility x a seeded 0.85-1.15 factor x 0.6 contamination draw | source-verified | `#advanceHatcheryNight`, `INCUBATION_DAYS`, `HATCH_FERTILITY_RATE` |
| Placement raises herd head under the housing cap and stamps the broiler age clock at 0 | source-verified | `#placeChicks`, `src/farmbench/engine/housing.ts#checkHousingCapacity` |
| Light is bounded 8-18 h; the stimulatory point is 14 h; light factor is `(h-10)/4` clamped 0..1 | source-verified | `#setLayerLightProgram`, `#layerLayMultiplier`, `LAY_LIGHT_HOURS_MIN/MAX`, `STIMULATORY_LIGHT_HOURS` |
| Molt costs 2,500c, is per-batch when ambiguous (`BATCH_REQUIRED`), and suppresses lay to 0.15 for 45 days | source-verified | `#startForcedMolt`, `#advanceLayerProgramNight`, `#layerProductionFactor`, `MOLT_COST_CENTS`, `MOLT_RECOVERY_DAYS` |
| Molt recovery deletes the molt stamp and adds +4 shell quality; it does not reset the age taper | source-verified (defect) | `#advanceLayerProgramNight` (lines 853-865), `#layerAgeFactor` |
| Night passes are called from the labor system | source-verified | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (lines 537-538), inside `#createLaborSystem`'s `run` |
| The rearing -> laying / finish transition is Night-only and age-based from placement | source-verified | `#advanceLayerProgramNight` (lines 832-847) |
| Poultry seam invariants bound 12 batches, unique ids, phase/kind enum, non-negative counts, `hatched <= eggsSet`, photoperiod 8-18 | source-verified | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` |
| Registered flocks produce at most the unregistered baseline | source-verified (defect) | `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (registered branch, lines 566-575) |

## Trace - per action

### `register`
- Tool/schema: `manage_poultry action=register` with `herdId`/`herd_id` (anyOf branch).
- Handler: `poultryToolEntries[0].invoke` -> `registerPoultryCycle(state, herdId)`.
- Engine mutation: writes `HerdState.poultryCycle = { batches, incubatorCapacityEggs: 500, moltCount: 0 }`.
- Night caller: none; `advanceLayerProgramNight` maintains the seeded batch afterwards.
- Persisted state/invariant: `assertPoultryState`; seeded batch `eggsSet = hatched = birdCount = herd.head`.
- Observation: `poultryNextActions` register hint disappears; `flock.registered` becomes true.
- Ledger/NAV: none (free).

### `set_eggs`
- Tool/schema: `action=set_eggs`, `herdId|herd_id`, `eggs` (number).
- Handler: `setIncubatorEggs(state, herdId, eggs, clock)`.
- Engine mutation: compacts terminal batches; plans `ceil(eggs/500)` batches (max 12 pipeline); charges 120c per egg; appends incubating batches with ids `BATCH-<herdId>-<year>-<day>-<n>`.
- Rejections: `NOT_FOUND`, `WRONG_SPECIES`, `VALIDATION_ERROR` (with capacity/active/unplanned detail), `INSUFFICIENT_FUNDS`.
- Persisted state/invariant: batches bounded at 12; `hatched <= eggsSet`.
- Observation: after hatching, `poultryNextActions`/`poultryAlerts` raise place/hatch hints.
- Ledger/NAV: debit `livestock`, credit `cash` (`#pay`).
- Defect: the tool returns only `{id, eggs}`; `batchesPlanned` and `expectedPlacementDays` from `PoultryResult` never reach the agent (CHK-06).

### `place`
- Tool/schema: `action=place`, `herdId|herd_id`, `batchId|batch_id`.
- Handler: `placeChicks`.
- Engine mutation: requires batch `rearing` with `hatched >= 1` and `birdCount == 0`; checks housing occupancy or species cap; sets `birdCount = hatched`, placement stamps, shell 96; raises `herd.head`; for broilers resets `daysSinceBirth = 0` and seed weight.
- Rejections: `NOT_FOUND`, `NOT_READY`, `ALREADY_CONTAINED`, `HOUSING_FULL` (with `enablingTool: create_housing` when no structure).
- Persisted state/invariant: broiler placement requires a herd age stamp (`assertPoultryState`).
- Ledger/NAV: none; head rises without book value (per-head value dilutes).

### `light`
- Tool/schema: `action=light`, `herdId|herd_id`, optional `batchId|batch_id`, `hours` (number).
- Handler: `setLayerLightProgram`.
- Engine mutation: stamps `photoperiodHours` on one batch or every eligible (`laying`/`rearing`) batch.
- Rejections: `VALIDATION_ERROR` outside 8-18; `NOT_READY`/`UNKNOWN_BATCH`.
- Effect: `layerLayMultiplier` light factor; 12 h (the default for placed cohorts) is 0.5, 14 h is 1.0.
- Ledger/NAV: none.

### `molt`
- Tool/schema: `action=molt`, `herdId|herd_id`, optional `batchId|batch_id`.
- Handler: `startForcedMolt`.
- Engine mutation: requires a laying batch with no active molt; refuses ambiguity (`BATCH_REQUIRED`), unknown batch, non-laying, already molting; charges 2,500c; stamps `moltYearIndex/moltDay`, reduces shell by 6 (floor 60), increments `moltCount`.
- Night caller: `advanceLayerProgramNight` clears the stamp after 45 days and adds +4 shell.
- Ledger/NAV: debit `livestock`, credit `cash`.
- Defect: no lay reset (CHK-02).

### `status`
- Tool/schema: `action=status` only.
- Handler: reads registered herds, batch fields and `layerLayMultiplier(batch)`.
- Defect: no clock is passed and the molt override is not applied, so `layMultiplier` differs from the live `layerProductionFactor` (CHK-07). `alerts` are ids only.

## Layer-program arithmetic (source-verified formulas)

- `layerProductionFactor.multiplier` = bird-weighted average of `moltDay !== undefined ? 0.15 : layerLayMultiplier(batch)`, where `layerLayMultiplier = lightFactor x shellFactor x ageFactor`, each in `[0,1]`.
- At registration the seeded batch has 14 h light, 100% shell, age factor 0.85 (`matureDays = 0`), so the multiplier is **0.85** versus **1.0** for the same unregistered flock.
- `ageFactor` peaks at 1.0 at 150 days past the rearing window and falls to a 0.6 floor at 510 days; the unregistered flock never tapers.
- A placed cohort defaults to 12 h light (0.5) and 96% shell (0.96), so it produces at `0.5 x 0.96 x ageFactor` until the agent calls `light`.
- A forced molt sacrifices 45 days at 0.15 (about 38.25 lost lay-days per bird) for 2,500c and a net shell change of -2 points, with no age reset.

## Findings touching this stage

- **CHK-01 (High)** - registered layer program can only reduce egg output.
- **CHK-02 (High)** - forced molt is net-negative and never resets the lay curve.
- **CHK-04 (High)** - `buy_livestock` restocks do not join the batch programme.
- **CHK-06 (Medium)** - `set_eggs` planning feedback dropped at the tool surface.
- **CHK-07 (Medium)** - `status.layMultiplier` disagrees with live production.
- **CHK-13 (Low)** - `expectedPlacementDays` ignores year rollover (engine side).
- **CHK-15 (Low)** - molt recommended on any laying flock.
- **CHK-16 (Low)** - batch bird counts can exceed live head.
