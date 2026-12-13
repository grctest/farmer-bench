# Stage 1 - Orientation

Source-only: no seed, no probe. Claims **source-verified**.

Tools: `get_herd_status` (`foundation.ts`, order 130), `get_field_status` (`observability.ts`, order 1.5), `manage_pasture action=status` (`field-work.ts:1506`), `check_rotation` (`housing.ts`, order 81.7), `get_lease_status` (`leases.ts:1912`).

| Needed before grazing | Source | Visible? |
| --- | --- | --- |
| Herd forage demand | `get_herd_status` reserves (`reserveQualityReport`), `herdRationStatus`; `animal.daily_feed_kg_per_head` in the tick | Yes (indirect) |
| Leased acres/AUM | `get_lease_status` agreements (`acres`, `basis`, `animalUnitMonths`, `rateCentsPerAum`, `pastureFieldId`) | Yes |
| Standing forage | `get_field_status` / `manage_pasture action=status` (`field.forageKgHa`, `pastureAcres`); paddock `forageKgHa` via rotation data | Yes |
| Paddock rest | `check_rotation` (`restDays`, `canRotate`), rotation data `restDays` | Yes |
| Residual | `check_rotation` does not publish `residualCm`; it is updated by grazing and returned by `graze_paddock` (`overgrazed`) | **Partial** |
| Water | `check_rotation` (`drinkableWaterShare`, `waterHeated`) from `paddockWaterShare` and the seeded `tMinC` | Yes |
| Fence | `check_rotation` / `fence_check` (`FENCE_DOWN`) | Yes |
| Density | `get_herd_status` does not publish AU/ha; the tick computes it internally (`livestock-tick.ts:1307`) and applies the penalty | **Hidden** until the condition/mortality effect is observed |

Evidence matrix: Exposed pass, Reachable pass, Executed pass (pure reads), Effective pass, Observable partial (residual and density not read out before action), Settled n/a, Repeatable pass.

Stage verdict: **partially functional** - the agent can see most pre-graze state, but stocking density and residual are only observable after the fact.
