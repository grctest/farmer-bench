# Gate 04 — Propagating

**Verdict: Partially functional.**

Weed escape and lost N/quality propagate to the follower field through live
callers on the whole-field path (`fieldHistory`, `weedSeedbank`, soil N,
`refinedRotationQualityFactor`, `rotationWeedPressure`). Propagation is absent or
bypassed on the zoned path and the interseed seam, and shared labour/equipment
capacity does not bind the intercrop seam at all.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool | `terminate_crop`, `plant_intercrop`, `terminate_intercrop`, `graze_cover_crop`, next `plant_field` |
| Handler | `applyCoverTermination` (`crop-operations.ts`); `terminateIntercrop` (`intercropping.ts`); `refinedRotationQualityFactor` / `rotationWeedPressure` / `rotationPathogenPressure` (`crop-quality.ts`) |
| Engine mutation | `field.fieldHistory` row (`cover_mix`, year, `yieldPerAcre = round(38 × biomassFraction)`); `field.weedSeedbank × 0.85`; `field.soil.nitrogenKgHa` (+N); `field.residueKgHa` |
| Scheduler / Night caller | next crop `applyPlantCompletion` reads `refinedRotationQualityFactor` and `unharvestedCarryoverFitnessFactor`; `agronomy.ts` applies per-tick `weedSeedbank`; follower yield via `yield.ts#waterStressFactor` and weed multipliers reads `field.weedSeedbank` |
| Persisted state | follower `cropStand` (`initialQuality`, `plantingFitness`), follower `cropQuality` (`cumulativeQuality`), `field.weedSeedbank`, `field.fieldHistory` |
| Observation | `fieldHistory` in `get_field_status`; `weed:<fieldId>:seedbank` alert from `weedManagementAlerts` (`observe-alerts.ts`) |
| Recovery | terminate before the follower is planted; `FIELD_OCCUPIED` blocks planting while the cover stands |
| Buyer gate | n/a (follower is a cash crop) |
| Ledger / NAV | follower yield/quality changes propagate into cash and NAV; `soilServiceCreditCents` read by `scoreFarmRun` |
| Evidence class | `source-verified` |

## Spread paths (source-verified)

1. **Weed escape → follower yield**: `field.weedSeedbank` feeds the follower's
   weed pressure (`yield.ts` `1 - 0.15 × clamp01(weedSeedbank)` and
   `rotationWeedPressure` `-0.05` legume credit). With a standing healthy cover,
   the agronomy tick computes `escaped = stand exists && !weededRecently` and
   `coverCrop = true`, so daily net is `+0.06 - 0.05 = +0.01` — the live caller
   raises the bank instead of lowering it (F6).
2. **Soil legacy → follower N**: `applyCoverTermination` writes
   `applyNutrients(field.soil, { nitrogenKgHa })` which flows into the next
   crop's `soilNutrientUptakeKgHa` / nutrient quality.
3. **+2% quality and −0.05 weed pressure**: only if a `cover_mix` `fieldHistory`
   row exists for the predecessor (`refinedRotationQualityFactor` line 706;
   `rotationWeedPressure` line 1862). The interseed seam never writes that row
   (F2), so it cannot propagate.
4. **Shared labour / equipment**: the `plant_intercrop` / `terminate_intercrop` /
   `graze_cover_crop` handlers post cash (`pay()`) but create no work order and
   bind no machine/operator (F8); they do not consume shared capacity.

## Verdict rationale

- The whole-field propagation chain is live and source-verified.
- Propagation is missing on the zoned termination path (F1) and the interseed
  seam (F2), and the weed-escape sign is inverted for a standing cover (F6).
