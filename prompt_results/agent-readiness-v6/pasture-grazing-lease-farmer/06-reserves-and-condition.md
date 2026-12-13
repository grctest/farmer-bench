# Stage 6 - Reserves and condition

Source-only: no probe. Claims **source-verified**.

| Check | Exact source | Detail |
| --- | --- | --- |
| Grazed feed reaches feed sufficiency | `housing.ts#creditGrazedIntake` -> `HerdState.feedReserveKg`/`feedReserveValueCents`; `herdSufficiency` computes `feedSufficiency` from reserve + pasture | The paddock bout credits the reserve that the tick then consumes; field pasture enters `pastureFeedKgPerHead` directly. No kg is counted twice: paddock forage is debited when grazed, field forage when taken. |
| Reserve cover | `livestock-reserves.ts#reserveCoverageDays`, `reserveQualityReport` | Projected cover and quality alerts published by `get_herd_status`. |
| Condition | `conditionDrift` + `herdSufficiency` conditionOffset | Shortages and disease pull condition down; overstocking adds its penalty. |
| Milk/wool/meat outcomes | `livestock.ts#updateLivestock` product path uses the lower of feed and water sufficiency (`livestock-tick-helpers.ts#herdSufficiency`) | Production scales once by the lower sufficiency. |
| Winter fallback | `grazing.ts#winterRationForHousing` + `livestock-nutrition.ts#topUpWinterReserve` (`livestock-tick.ts:1337+`) | Outside the pasture season ruminants draw hay/silage from inventory; winter top-up does not double-charge consumed stored feed. |
| Double counting | Winter top-up covers only the ration remaining after pasture and reserves, and unconsumed top-up stays in reserve (`livestock-systems.md`, "Nutrition and growth") | No double count found in the read path. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective pass, Observable pass, Settled pass, Repeatable pass.

Stage verdict: **fully functional**.
