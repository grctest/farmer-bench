# Stage 5: Herd accounts — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Grazed feed into `feedReserveKg`/`feedReserveValueCents`, manure into `manureKg` and field N, then `allocateSequentialShares`, `reserveCoverageDays` and `advanceHerdForTick`; whether `manureHandlingEconomics` has a live caller.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Feed credit | `grazeCoverCrop` adds `consumedKgHa × acresToHectares(field.acres)` kg to `herd.feedReserveKg` and nominal value to `feedReserveValueCents` | source-verified |
| Manure credit | `MANURE_KG_PER_HEAD_DAY = 12` × head × days to `herd.manureKg` and `manureKgHa × 0.02` N via `applyNutrients` | source-verified |
| Reserve read | `reserveCoverageDays` derives cover from the persisted reserve and per-head needs | source-verified |
| Allocation | `allocateSequentialShares` distributes feed/water shares deterministically per head | source-verified |
| Night mutation | `advanceHerdForTick` consumes persisted reserve and settles condition/mortality | source-verified |
| Shared units | `NOMINAL_FEED_VALUE_CENTS_PER_KG` is the single feed value authority used by both grazing and reserves | source-verified |
| Handling cost | `manureHandlingEconomics` is exported from `grazing.ts` with no production caller found by caller search | source-verified |
| Ledger / NAV | Grazing labour posts once; herd value changes are priced by the NAV herd bucket | source-verified |
| Invariants | Reserve quantities and head are checked by livestock invariants | source-verified |

## Positive path

A graze raises the herd's persisted feed reserve and manure N, which later Night passes consume as real feed and nutrient truth.

## Negative / guard path

A herd with no companion gets no credit. **L-60-3:** returned manure is not charged the published handling cost, so the account is incomplete but not corrupting.

## Exact source citations

- src/farmbench/engine/intercropping.ts#grazeCoverCrop#MANURE_KG_PER_HEAD_DAY
- src/farmbench/engine/grazing.ts#manureHandlingEconomics
- src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays#allocateSequentialShares#NOMINAL_FEED_VALUE_CENTS_PER_KG
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **L-60-3 (Low):** no live caller for manure handling economics.
