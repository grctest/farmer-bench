# Stage 5 — Penalties

**Verdict: partially functional.** Rotation quality reaches daily quality and harvest, but zoned fields pay the same penalty twice and the continuous-corn ceiling is a separate path.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | quality readouts and harvest grade |
| Reachable | pass | any growing crop |
| Executed | pass | `agronomy.ts:2038-2045` multiplies `refinedRotationQualityFactor(fieldHistory, crop)` and `zonedRotationPenaltyFactor(zoneHistories, crop, year)` into `managementQuality`; `soilMemoryYieldFactor` at 1834 | source-verified |
| Effective | partial | for zoned fields the merged zone history feeds both factors (RP-3); root-crop interval and pathogen/weed pressure are inside the field factor | source-verified |
| Observable | pass | `get_field_status` and zone alerts expose pathogen/weed pressure (`observability.ts:689-691`) |
| Settled/durable | pass | factor flows into yield/grade/lot value |
| Double count | fail (zoned) | `mergePriorCropHistoriesToField` writes zone-derived history into `fieldHistory` at zone commit (`crop-zone-commit.ts:230`), then agronomy applies the zone factor again | source-verified |

## Trace

- Engine: `refinedRotationQualityFactor` (`crop-quality.ts:643`), `rotationPathogenPressure` (675), `rotationWeedPressure` (676), `continuousCornFactorForHistory`/`continuousCornYieldFactor`/`soilMemoryYieldFactor` (`yield.ts`), `createAgronomySystem` (`agronomy.ts`), `zonedRotationPenaltyFactor` (`field-history.ts:538`), `rotationPenaltyForFieldZone` (549).
- Persisted state: `fieldHistory`, `zoneHistories`, `cropStand`.
- Ledger/NAV: via harvest lot value.
- Symbols: `ROTATION_INTERVAL_YEARS`, `CARRYOVER_*`.

## Notes

- RP-3: the field factor already reflects zone history (merged per year), and the acre-weighted zone factor multiplies it again. A zone repeating corn loses more than the same sequence on an unzoned field.
- RP-5: `rotationPenaltyForZone` is used by `zonedRotationPenaltyFactor` (live) but its `penaltyFactor` readout is advisory; `plantingRotationQuality` is not consumed by settlement.
- Continuous-corn yield factor is a separate harvest-time ceiling, so a corn-after-corn field can be hit by both the daily quality factor and the harvest ceiling; whether that is intended double-counting is not documented.
