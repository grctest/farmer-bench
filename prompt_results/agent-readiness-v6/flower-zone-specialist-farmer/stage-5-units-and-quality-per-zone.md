# Stage 5 — Units and quality per zone (source-verified, `realism_v1`)

Control: seed **1** recorded (not executed), ruleset **`standard`** (zone claims qualified as `realism_v1`-gated), scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Per-zone stem/bunch units are preserved; no root-weight or bushel fallback converts a flower lot.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| zone yield factor | `engine/field-zones.ts#fieldZonesYieldFactor` | source-verified | supported (realism_v1) |
| quality accumulation | `engine/phenology.ts#dailyQualityProduct`, `withStandTelemetry` | source-verified | supported |
| flower lot quantity | `postharvest.ts#lotQuantityKg`, `value-added-processing.ts#rawLotQuantityKg` | source-verified | supported |
| no unit conversion at sale | `storage-logistics.ts#isRootWeightUnit`, `markets.ts#bushelOnlyLotBlock` | source-verified | supported |
| flower heat calibration | no flower key | source-verified | **AUD-02 (open)** |

**Trace:** zone quality → `dailyQualityProduct` → `flowerHarvestGrade` → `bunch` lot with state-derived grade/value → sale unit gate. Heat stress on zone flowers is only generically weighted (AUD-02).

**Verdict: supported, with AUD-02 carried.** Economics not verifiable from source.
