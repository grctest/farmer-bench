# Gate 4 — Propagating

Damage reaches neighbouring fields, blocks, water/pumps, stored lots, herds, structures and shared capacity via real callers. Evidence class: **source-verified**.

| Source | Spread | Real caller | Persisted evidence |
|---|---|---|---|
| Hail swath | in-swath fields damaged, out-of-swath spared | `hailSwathIntensity` uses per-field `fieldLocationFromId`; `hailDamageForField` | stand quality per field |
| Storm / flood | structures, stored lots, power, incidents | event → `openIncident`; structure damage `applyStructureWeatherDamage`; power outage | structure condition, incident, power state |
| Drought regime | ET uplift, water demand, irrigation need | `applyClimateRegime`, soil water flux | soil water, `climate` regime |
| Drainage failure | failed ditch/culvert/lane lowers drainage coefficient; waterlogged neighbours | `drainageAssetServiceFactor` → `effectiveDrainageCoefficientMmPerDay` | infrastructure asset condition |
| Pest pressure | inter-zone spillover and rotation inoculum | `spreadPestZoneToZone` (capped 0.05/tick), `rotationPathogenPressure` | field/zone pressure, field history |
| Herd heat/cold | health and condition into welfare, milk, sale gate | livestock tick → `herdWelfare`, `saleGateForHerd` | herd health/condition |
| Shared water | one pump serves fields and stock water | `waterSystemStatus`, `checkStockWater` | water ops state |
| Capacity | damaged machine/worker lowers slots | `capacityResourcesForState` | machine/worker state |
| NAV | structural bucket and habitat/quality buckets | `environmentalQualityBreakdown`, `computeNav` | signed NAV buckets |

Neighbour separation is real: hail geometry is per-field position, and microclimate identity is per `parcelId:fieldId` (`microclimateForIdentity`) with `microclimateCentroidGapM` disclosing that the two hash bases differ.

## Verdict

Gate 4 passes.
