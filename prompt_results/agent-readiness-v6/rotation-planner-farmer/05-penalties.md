# Stage 5 — Penalties

Live paths: `refinedRotationQualityFactor` (pathogen/weed/root/consecutive),
`zonedRotationPenaltyFactor`, continuous-corn ceiling
(`continuousCornYieldFactor`), into daily quality → biological yield →
harvest grade/lot value.

## Evidence matrix

| Gate | Tool / schema | Registration & availability | Handler → engine | Scheduler/Night (agronomy caller) | Persisted state | Observation | Ledger/NAV (settlement) | Symbols | Class / verdict |
|---|---|---|---|---|---|---|---|---|---|
| Effective | daily quality, whole-field & zoned | — | `managementQuality = refinedRotationQualityFactor(fieldHistory,crop) × zonedRotationPenaltyFactor(field,crop,year)` (`agronomy.ts:1981-1999`) | agronomy tick (Night/day) + spatial grid tick uses refined only (`spatial/grid-tick.ts:670`) | `cropQuality` on field/stand | `rotationPathogenPressure` readout (Stage 1) | flows into biological yield (`yield.ts#biologicalYield:28-33`) | `engine/crop-quality.ts#refinedRotationQualityFactor:640-675` (consecutive −3%−3%/yr floor 0.86, same≥3 ×0.98, root-in-2 ×0.96, pathogen −8%×P, weed −4%×W, legume ×1.02, clamp 0.72–1.05); `engine/field-history.ts#zonedRotationPenaltyFactor:538-561` (acre-weighted, zone-less ⇒ 1) | SV — live, **R-05 double-count on zoned fields** |
| Effective | continuous-corn ceiling: yr2 −5%, yr3 −10%, yr4+ −15% (`yield.ts:332-355`); `consecutiveCornSeasons` counts corn/corn_early run + current (`:46-59`) | — | whole-field harvest: `harvestedYield(..., {fieldHistory, cropId})` (`crop-completion-harvest.ts:597-602`) applies factor | scheduler completion → `harvestToInventory` lot | history written at harvest (`withFieldAndZoneHistoryOncePerCropYear`) | lot `harvestReport` carries yields | lot quantity/value via `settledLotPriceCents` ladder at sale (caller price not accepted on this path) | SV — whole-field pass |
| Effective | zone harvest ceiling | — | `harvestZone` computes `bioYield × efficiency × (1−combineLoss%) − spoilage` (`crop-zones.ts:1059-1069`) with **no** `continuousCornFactorForHistory`/`harvestedYield` call | zone completion (`crop-zone-commit.ts:398`) | zone history appended (`appendZoneHistory`) | lot report lacks ceiling term | zoned continuous corn settles at full biological×efficiency | SV — **fail, R-02 High (narrowed)** |
| Executed | planting activation | `createPlantingWorkOrder` binds seed/machine/operator, queues or activates via scheduler (`registry-work-order-planting.ts`, `scheduler/index.ts#runScheduler`) | completion writes history once per crop-year | — | grade/value from lot | — | SV — pass |

## Trace

Field vs zone agreement: zone-less fields get refined-only (zoned factor = 1);
zoned fields get refined × zoned, where refined already charges consecutive
(−0.03 −0.03×(n−1)) and the zoned acceptance factor charges consecutive again
(0.04/yr, `field-history.ts:181-188`) plus interval shortfall — the same
signal priced twice (R-05). Spatial grid path charges refined only, so the
three surfaces (field tick, zone tick composition, spatial cells) disagree
for zoned continuous corn. No penalty is applied twice within the whole-field
harvest ceiling itself: ceiling multiplies once at `harvestedYield`, and
daily quality already included refined rotation — consecutive corn therefore
pays daily-quality **and** ceiling on the whole-field path; that compounding
is at least uniform there, unlike the zone path which pays neither ceiling.

**Stage verdict: Partially functional (R-02, R-05).** Runtime not re-probed.
