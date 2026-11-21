# Stage 2 — Scouting

Does a paid scouting visit charge the published fee and owner hours, shape a noisy finding, and actually change the treatment decision?

## Intended behavior

`lat.md/precision-agronomy.md#Scouting` prices visits with `SCOUTING_BASE_FEE_CENTS` and `SCOUTING_CENTS_PER_ACRE`, bounds spend/owner hours, shapes the report with `scoutingObservation`, and caps retained history with `SCOUTING_HISTORY_LIMIT`. `lat.md/information-programs.md#Sensors and subscriptions` says paid sensors/subscriptions reduce scouting noise. `lat.md/precision-agronomy.md#Pest pressure` says the degree-day model is what scouting should be observing.

## What works now

- **Fees and hours are real and settled.** `scout_field_visit` (probe: 40-acre `F-001`) returned `costCents: 2500` and `ownerHours: 0.75`. This matches `scoutingCostCents` = 1,500 + ceil(40 × 25) and `scoutingOwnerHours` = clamp(0.5 + 40/160, 0.5, 4) (`src/farmbench/engine/scouting.ts#SCOUTING_BASE_FEE_CENTS`, `#SCOUTING_CENTS_PER_ACRE`, `#scoutingCostCents`, `#scoutingOwnerHours`). `payCash` posts the cash movement and `withInfo(... addOwnerHours ...)` books the hours before the record is stored (`src/farmbench/tools/registry/info-economy.ts:599-606`).
- **Observation shaping is real and bounded.** `scoutingObservation` draws seeded normal noise per key from `ERROR_PROFILES` (pest: 0.08 weeds / 0.06 insects / 0.05 disease absolute error), clamps the multiplier to [0.15, 1], and publishes `precision` and `errorBand` (`src/farmbench/engine/scouting.ts#scoutingObservation`, `:136-228`). Probe: `precision 0.45` at multiplier 1, values `weeds 0.173, insects 0.1, disease 0.199` against engine truth `weeds 0.21, insects 0.14, disease 0.1`.
- **Paid fidelity lowers noise.** The tool folds `sensorNoiseMultiplier` and `scoutingSubscriptionMultiplier` into the visit's multiplier (`src/farmbench/tools/registry/info-economy.ts:572-590`), consistent with the sibling audit's measured fidelity improvement. Sensor coverage is per-field/focus, so an uncovered field stays at multiplier 1.
- **History is bounded and readable.** `createScoutingRecord` stores cost, hours, focus, dated observation; `appendScoutingRecord` keeps 12 records per field; `get_scouting_history` exposes both records and per-focus summaries. Probe confirmed one record and `visits:1` after one visit.
- The paid visit also appends to `field.scoutingHistory` via `appendFieldScoutingObservation` (`src/farmbench/tools/registry/info-records.ts#appendFieldScoutingObservation`), so it does satisfy `hasRecentScouting` and lifts `scoutingEfficacyFactor` from 0.7 to 1.0 at spray settlement (`src/farmbench/engine/crop-operations.ts:556-561`).

## What is broken or missing now

- **The paid visit does not produce an economic-threshold decision, so it does not feed the spray gate (IPM-2, High).** `toScoutingObservationState` emits only `{id, yearIndex, day, pressure, uncertainty, source}` (`src/farmbench/tools/registry/info-records.ts#toScoutingObservationState`, `:69-79`). `sprayThresholdBlock` looks for `entry.treatment` on `field.scoutingHistory` (`src/farmbench/tools/registry/field-work.ts:100-119`), which only the **free** `scout_field` writes (`:590-614`, `:621-624`). Probe: after a paid visit, `spray_field` returned `INSUFFICIENT_INVENTORY` (no threshold block); after a free below-threshold scout it returned `BELOW_ACTION_THRESHOLD`. The strategy's "pay to scout before treating" discipline is therefore satisfied for free, and the $25 visit buys only a nicer number and a spray-efficacy bonus.
- **The observed pest pressure is not produced by the degree-day model (IPM-5, Medium).** `scoutingTruth` for `pest`/`weed` calls `pestPressureComponents` (`src/farmbench/engine/scouting.ts:59-85`), a seeded hash-drift proxy in `src/farmbench/engine/agronomy.ts#pestPressureComponents` (`:204-244`). `pestDegreeDayPressure`, `pestDailyGrowth` and `diseaseInfectionPressure` are not used to generate the pressure that the agent scouts. The degree-day/leaf-wetness story in `lat.md/precision-agronomy.md#Pest pressure` is only applied afterwards inside the *advice* helper, not to world truth.
- **Climate is not threaded into moisture scouting (shared with the sibling's PA-20, Low).** `scoutingTruth`/`scoutingObservation`/`createScoutingRecord` accept `climate` (`src/farmbench/engine/scouting.ts:57,175,238`), but the paid-visit caller passes none (`src/farmbench/tools/registry/info-economy.ts:591-598`), so moisture visits use neutral climate. Out of the persona's core lens but noted for completeness.

## Exact fixes

1. **IPM-2:** have `toScoutingObservationState` compute and attach a `treatment` decision from the visit's noisy `pressure` (reusing `pestTreatmentDecision` with the field's crop value and stage), or change `sprayThresholdBlock` to read `info.scoutingHistory` records and derive the gate from their `pressure`. Add a seed-1 regression that a paid visit below threshold yields `BELOW_ACTION_THRESHOLD`.
2. **IPM-5:** make `pestPressureComponents` accumulate `pestDailyGrowth` (which already uses `pestDegreeDaysForDay` and `leafWetnessHours`) across days instead of the hash-proxy growth terms, so what scouting observes is the degree-day/disease model the docs describe.
3. **Climate:** pass `state.climate` into `createScoutingRecord` at `src/farmbench/tools/registry/info-economy.ts:591-598`.
