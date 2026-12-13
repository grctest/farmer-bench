# Soil-erosion runoff farmer - agentic readiness audit

Narrow environmental lens: rainfall and ground cover drive soil erosion and
phosphorus/potassium runoff as a real environmental externality. Source-only
audit: no app, dispatcher probe, model provider or test suite was run. Runtime
claims are marked `not re-probed`.

## Verdict

**Partially ready.** Rain, slope and cover do drive a real soil/nutrient debit,
tillage policy is reachable, and the neighbour complaint settles standing
(`source-verified`). The complaint is not well-coupled to the physics: it fires
from a stored annual erosion rate with a floor above its own threshold for
conventional tillage, so it is effectively weekly whatever the weather, while
paid mitigation restores at most 12 points. The erosion rain driver is also a
daily proxy rather than the rainfall regime.

## Stage index

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | ready |
| 2 Tillage and residue choices | [02-tillage-residue.md](02-tillage-residue.md) | ready with caveats |
| 3 Rain-driven erosion and nutrient runoff | [03-erosion-runoff.md](03-erosion-runoff.md) | partial |
| 4 Neighbour water-quality complaint | [04-neighbour-complaint.md](04-neighbour-complaint.md) | broken calibration |
| 5 Fertility and yield debit | [05-fertility-yield-debit.md](05-fertility-yield-debit.md) | partial |
| 6 Profit | [06-profit.md](06-profit.md) | inconclusive |

Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

- `source-verified` - read directly in the cited `src/` symbol chain.
- `committed-artifact` - from a committed document or reference result.
- `historical` - design-doc intent, not re-checked at runtime.
- `not re-probed` - runtime behavior this source-only audit cannot claim.

## Key sources

- `lat.md/crops.md` (Soil; Tillage strategy and field plans; Yield and harvest)
- `lat.md/land-water.md` (Drainage)
- `lat.md/community-welfare.md` (Community standing)
- `lat.md/environmental-systems.md` (Environmental readiness integration)
- `src/farmbench/engine/soil.ts` (`erosionLossKgHaPerYear`,
  `phosphorusPotassiumRunoffKgHa`, `runoffForField`, `slopePctForField`,
  `coverFractionForField`, `applyErosionSoilDebit`, `applyNutrientFlux`)
- `src/farmbench/engine/agronomy.ts` (erosion/runoff settlement in the tick)
- `src/farmbench/engine/agronomy-field-weather.ts`
  (`settleFieldWeatherAndSoil`)
- `src/farmbench/engine/tillage-policy.ts` (`TILLAGE_POLICIES`,
  `tillagePolicyFor`)
- `src/farmbench/engine/tile-drainage.ts` (`waterwaySedimentLossKgHa`,
  `waterwaySedimentLossForField`)
- `src/farmbench/engine/community.ts` (`COMMUNITY_COMPLAINT_KINDS`,
  `recordNeighbourComplaint`, `causalComplaintSignals`,
  `applyCommunityComplaintEvents`, `complaintStandingDelta`)
- `src/farmbench/tools/registry/field-work.ts` (`set_tillage_system`)
- `src/farmbench/tools/registry/community.ts` (`respond_to_complaint`)
- `src/farmbench/engine/observe-views.ts` (field erosion/runoff projection)
