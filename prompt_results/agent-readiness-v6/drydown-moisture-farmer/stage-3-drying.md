# Stage 3 — Drying

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `storage.ts#manage_storage:1518` (M/A/E), `#store_grain:1550` | one entry each | source-verified |
| Reachable | `lotId` admitted; `REQUIRED_TOOL_ARGS` | lot must exist and be `bu` | source-verified |
| Executed | `storage.ts#dryBatch:568` inline dryer resolver | capacity-limited plan; ignored caller economics | source-verified |
| Effective | `drying.ts#planDryerBatch/#dryGrainLot/#dryerBatchFuelGallons` | accepted/overflow/heat damage once | source-verified |
| Observable | `ALREADY_DRY`/`UNSAFE_STORAGE`/`DRYER_BROKEN` | specific, non-destructive | source-verified |
| Settled | fuel/ledger once; `assertStateInvariants` | source-verified |
| Repeatable | retry cannot dry/charge same bushels twice | source-verified |

## Complete trace

`manage_storage action=dry/dry_batch` resolves the persisted dryer, profiles and capacity; caller `capacityBuPerHour`/`fuelLitresPerBu`/`rateCentsPerBu` are echoed in `ignoredArgs` (`:628-634`). `targetMoisturePct`, `availableHours` and `maxMoisturePct` are read but absent from the schema vocabulary, so closed validation rejects them (V31-04, Low); engine defaults apply. No double charge is source-verified.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`. Historical stage analysis above is retained; no runtime probe was run.
