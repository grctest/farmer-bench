# Stage 7 - Profit

**Evidence basis:** rulesetId `realism_v1`; opening scenario `standard` (opening seed `''`); horizon 365 days / 1,460 ticks; run seed not fixed (source-only audit, no dispatcher probe).

**Verdict:** Not verifiable for economic viability. The incentive *structure* is source-visible and partially supported; no profitability claim is made.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Right-rate reward | Under-supply lowers `nutrientSufficiency` -> `nutrientQuality` -> daily quality product -> biological yield (`src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/engine/phenology.ts#dailyQualityProduct`). | source-verified |
| Over-application punishment | N costs 55 cents/lb (`src/farmbench/catalog/data/products/fertilizer.json`); losses via `#dailyDenitrificationLossKgHa`, `#nitrateLeachingKgHa`; burn only above 1.4x demand (`src/farmbench/engine/spatial-nutrients-spray-health.ts#N_BURN_RATIO_TRIGGER`); dry-bean moisture/value overlay (`src/farmbench/engine/crop-completion.ts#excessNitrogenHarvestOverlay`); potato excess-N grade cap (`#potatoExcessNitrogenGradeFactor`). | source-verified |
| Timing reward | Split-N 0.67 -> 1.0 (`src/farmbench/engine/nutrient-timing.ts#splitNitrogenEfficacy`); fall/wet-spring retention 0.75-0.975 (`#wetSpringRetention`). | source-verified |
| NAV settlement | Soil N is a signed NAV bucket capped at 1.1x (`src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`, `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, `SOIL_N_REFERENCE_KG_HA = 95`); marginal N NAV is about 28 cents per kg/ha per acre, far below the 55 cents/lb (about 121 cents/kg) input cost, so over-application cannot mint NAV. | source-verified (arithmetic) |
| Capital reachability | The only fertilize-capable machine is $24,000 (or $540/month) plus the $600 lime kit; opening cash is $100,000 and one 40-acre field. | source-verified |
| 365-day profitability | Not established. No dispatcher probe was authorized; no seed-1 or reference-farm profitability is assumed. | not probed |

## Trace

- Yield/quality coupling: `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/yield.ts#yieldPotential`, `#biologicalYield`.
- Loss physics: `src/farmbench/engine/soil.ts#updateSoilWithFlux`, `#dailyNitrogenMineralizationKgHa`, `#dailyDenitrificationLossKgHa`, `#nitrateLeachingKgHa`.
- Cost: `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`, `src/farmbench/engine/input-market.ts#placeInputOrder`.
- Score: `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#environmentalQualityBreakdown`.

## Discussion

- Technically, the year can punish both under- and over-application and rewards genuine splits; that is the right shape for the persona.
- Economically, the persona's edge is rotation-credit precision, but the rotation basis cannot occur in the canonical one-field, one-year opening (N29-R2), and the required spreader is a large fixed cost relative to 40 acres. Fall-N applied late in the run benefits a next crop that is outside the scored horizon.
- A second application/harvest cycle is not demonstrated: with one field and one crop year there is no source-verified second cycle; only repeated N passes inside a stand are supported.
- Terminal nutrient mass balance, ledger, NAV and invariants are only inspectable at runtime; source inspection shows the mass-balance assertion is in `updateSoilWithFlux` and NAV prices the soil bucket, but this audit does not claim a successful 365-day run.
