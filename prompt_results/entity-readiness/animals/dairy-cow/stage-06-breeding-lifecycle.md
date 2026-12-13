# Stage 6 - Breeding and lifecycle timing (right, too early, too late)

**Status: Partially functional (source-verified).** 283-day gestation, the Wood lactation, 305-day curve and 60-day dry constant exist; the live dry-off is day 245 and a mature cow's re-breed is gated at 450 days after calving. The annual calving interval is therefore not attainable.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Cow breeding window 450 d / BCS 2.5 / 283 d gestation | `breed` | `livestock-breeding.ts#BREEDING_WINDOWS.cow`; `breedingReady`; `breedLivestock` `BREEDING_NOT_READY` | `breeding` | rejection | none | source-verified |
| 283-day gestation, calving adds head | Night | `advanceGestation`, `advanceHerdGestation` (`daysBred`, litter from `REPRODUCTION_CURVES.cow.litterSize=1`) | `daysBred`, `daysSinceBirth` | due row | head | source-verified |
| 305-day lactation curve, 60-day dry constant | readouts | `calibrated-livestock.ts#CALIBRATED_DAIRY` (305/60), `woodLactationYieldLbPerDay` returns 0 past 305 | `lactationDay` | status | milk | source-verified |
| Dry-off due at day 245 | tick | `dairy-operations.ts#DAIRY_DRY_OFF_LACTATION_DAY = 305-60`; `#dairyDryOffDue`; `productUnitsPerHead` returns 0 when due; `DRY_OFF` notice | `lactationDay` | notice | no milk | source-verified |
| Re-breeding wait | `breed` | `dairy-operations.ts#REBREEDING_WAIT_DAYS.cow=60` via `rebreedingStatus` | `daysSinceBirth` | rejection `REBREEDING_TOO_SOON` | none | source-verified |
| Age gate after calving | `breed`, sync AI | `breedLivestock` readinessAge = `daysSinceBirth`; `advanced-reproduction.ts#isBreedingReady` same | `daysSinceBirth` reset to 0 at calving | `BREEDING_NOT_READY` | none | source-verified |
| Growth 40 -> 680 kg over 730 d at 6.5 FCR | reads | `livestock-growth.ts#SPECIES_GROWTH_CURVES.dairy_cow`; `#weightAtAgeKg` | `avgWeightKg` | status | value | source-verified |
| Genetics merit reaches milk | Night | `livestock-genetics.ts#dairyPeakYieldKgForHerd` in `livestock-tick.ts:1584` (±10 % cap) | genetics ledger | n/a | peak yield | source-verified |

## Trace

`breed` normalises to `cow`, checks the 60-day wait, then the 450-day/BCS window, then conception. At Night `daysBred` grows; at 283 the cow calves, `daysSinceBirth` and `lactationDay` reset, and the herd gains one head. Milking then follows the Wood curve governed by `lactationDay`, with product units zeroed once `dairyDryOffDue(245)` is true. Re-breeding is blocked by the 450-day age floor long before the 60-day wait or a 365-day interval matters.

## Findings

- **DC-04 (High):** a mature cow cannot re-breed for 450 days after calving. `advanceHerdGestation` resets `daysSinceBirth` to 0, and both `breedLivestock` and `advanced-reproduction.ts#isBreedingReady` use it as age against `BREEDING_WINDOWS.cow.minAgeDays = 450`. With 283-day gestation the next calving is at least 733 days after the last one, not the 365-day cycle the 305+60 model implies. Fix: persist a separate mature age (or apply the age floor only when there is no prior calving). Positive: a cow 60 days post-calving at BCS 3 breeds. Negative: a heifer under 450 days is refused.
- **DC-01 (Medium):** dry-off authority disagrees: the live gate uses day 245 (`305-60`), while the Wood curve and documented lactation run to 305. Milking stops 60 days early, so the dry period is 120 days and the published RHA (24,500-26,500 lb, computed over 305 days) is unreachable. Fix: dry off relative to the next calving date (due - 60) or document a 245-day milking window and recompute the RHA. Positive: the realized 305-day total matches the RHA band. Negative: a late-bred cow is not dried 60 days before calving.
- **DC-11 (Low):** because age resets at calving, the 2,190-day lifespan in `cullClassForHerd` never fires for a productive cow. Fix: read a persistent born-date/parity age. Positive: an aged cow is flagged. Negative: a young cow unchanged.
- **DC-12 (Low):** the prior caveat "`headWeightedTankTempC` has no live caller" is now stale: it is called by `bulkTankObservation`, which is used by the sale, observation and collect paths. Recorded as resolved, not a finding.
