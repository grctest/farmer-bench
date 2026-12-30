# 4. Imagery and prescriptions

## Scope

`order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation`; verify a fresh reading changes real per-zone rates, management zones work under the selected ruleset, `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode:precision_grid`, and irrigation/fertilizer work orders still require activation.

Evidence class: **source-verified**. Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year`, horizon 365 days / 1,460 ticks. See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `order_imagery` (`field_work`, phase `M/A/E`) | `imageryToolEntries` order 155; generated schema | `orderImagery`: validates product id, record cap (12), cash; derives noisy values from field quality/water/N with `baseNoise*(1+cloudRisk)*weatherSensorMultiplier`; posts ledger | none | `extendedSystems.imagery.orders` (bounded) | returns order id/cost; field observation exposes latest reading | debit `professional_fees`, credit `cash` | `src/farmbench/engine/imagery.ts#orderImagery` (line 126); `tools/registry/imagery.ts` line 26 | source-verified |
| Exposed | `get_imagery_status` (`field_work`, `*`, read) | order 157 | pure read | none | none | orders + `expiresAt`, `daysToExpiry`, `fresh`, `advice`, stale/expiring counts + alerts | none | `imagery.ts` line 75 | source-verified |
| Exposed | `apply_imagery_prescription` (`field_work`, phase `M/A/E`) | order 156 | `applyImageryPrescription`: checks order exists, `imageryFresh`, field exists, zones exist, cash; `imageryAdvice` → `setVariableIrrigation` → ledger | none | `field.variableIrrigation` overwritten; previous `vriSettlement` deleted | `NO_MANAGEMENT_ZONES` names `soil_test` `samplingMode:'precision_grid'`; expiry names `order_imagery` | debit `labor`, credit `cash` 45,000¢ | `src/farmbench/engine/imagery.ts#applyImageryPrescription` (205) | source-verified |
| Exposed | `set_variable_irrigation` (`field_work`, phase `M/A/E`) | `cropAnimalExpansionToolEntries` order 146 | `setVariableIrrigation`: ≤6 rates, unique zones, factor ∈ [0.5, 1.5], zone exists in realism or management seam | none | `field.variableIrrigation` | returns the accepted rates | none | `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` (141); `crop-animal-expansion.ts` line 277 | source-verified |
| Exposed | `schedule_irrigation` (`field_work`, phase `M/A/E`) | order 146.5 | `sensorIrrigationAdvice` (noisy moisture, probe narrows error) → `createIrrigateWorkOrder` → `assertIrrigationOrderGates` | scheduler runs order; `settleVariableIrrigation` on completion | `workOrders`; `vriSettlement`; zone `soilWaterMm` | `advisedMm`, `observedMoistureMm` (noised, never truth), `noiseMultiplier`, `confidencePct` | energy/water cost + rights usage on completion | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice` (265); `crop-animal-expansion.ts` line 318 | source-verified |
| Exposed | `schedule_fertigation` (`field_work`, phase `M/A/E`) | order 147 | creates irrigation then fertilizer work order; returns persisted statuses; rolls both back (returns original `state`) if fertilizer fails | scheduler runs both; no cross-operation ordering promise | both `workOrders` or none | `irrigationStatus`/`fertilizerStatus` | normal work-order settlement | `crop-animal-expansion.ts` line 373 | source-verified |
| Reachable | VRI settlement path | `settleVariableIrrigation` called from `water-rights.ts` completion; factors/zone ids resolved across `field.zones` ∪ `field.managementZones` | — | irrigation order completion | `water-rights.ts` `effectiveMm = weighted zone mean × deliveryFactor` | `vriSettlement` zone snapshot | water/energy cost based on `appliedMm` | `variable-irrigation.ts#settleVariableIrrigation` (101), `#irrigationZoneIds` (43); `water-rights.ts` line 1890 | source-verified |
| Effective | `imageryAdvice` per-zone? | `imageryAdvice` returns one field-wide `irrigationFactor`; `applyImageryPrescription` writes the same factor to every zone | — | — | all zones identical | — | — | `imagery.ts#imageryAdvice` (166) | source-verified |
| Effective | `NO_MANAGEMENT_ZONES` reachability | `applyImageryPrescription` tests `managementZones?.length ? managementZones : zones`; opening fields always carry 2 `zones` (`buildOpeningStripZonesForField`) | — | — | — | — | — | `imagery.ts` lines 216–233; `scenario.ts#buildOpeningStripZonesForField` (304) | source-verified |
| Executed | work-order activation | `createIrrigateWorkOrder` calls `maybeActivateCropWorkOrder(..., requireRunnable:true)`; `createFertilizerWorkOrder` does the same | binds or queues | — | — | `activate_work_order` hint only on the non-runnable legacy path | — | `registry-work-orders.ts` lines 1886, 2595 | source-verified |
| Settled / Durable | VRI factor exploit | `settleVariableIrrigation` computes `effectiveMm = appliedMm * factor` per zone then acreage-weighted mean; cost is based on `appliedMm` only | — | — | `vriSettlement` persisted on field | `zone.soilWaterMm` surfaced | **1.5× free effective water** when all zone factors = 1.5 | `variable-irrigation.ts#settleVariableIrrigation`; `water-rights.ts` line 1890 | source-verified |
| Observable / Recoverable | freshness | `applyImageryPrescription` refuses expired readings with `enablingTool:'order_imagery'`; `imageryAlerts` fires 2 days early + after expiry; `get_imagery_status` reports stale/expiring | — | — | expiry uses shared `infoNotExpired` calendar | alerts enter observation | — | `imagery.ts#imageryAlerts` (364); `observe-views.ts` line 7618 | source-verified |

## Trace

- **Imagery purchase.** `orderImagery` computes a noisy reading of cumulative quality, water and nitrate from field truth with product base noise, cloud risk and `weatherSensorMultiplier`, and stores only the noisy values + confidence in `extendedSystems.imagery.orders`. Cost is 90,000/120,000/180,000¢; no owner hours are charged.
- **Imagery prescription.** `applyImageryPrescription` requires a fresh reading, a field with zones, and 45,000¢ cash. It calls `imageryAdvice` (nitrogen factor and irrigation factor) and `setVariableIrrigation` with the **same** `irrigationFactor` for every zone. It does not require a planted crop stand.
- **VRI.** `setVariableIrrigation` accepts 1–6 unique zone ids and factors in [0.5, 1.5], verifying membership in `field.zones` ∪ `field.managementZones`. On irrigation completion, `settleVariableIrrigation` applies each zone's factor to the full `appliedMm` and the settlement uses the acreage-weighted mean; water volume, rights usage and energy cost are computed from `appliedMm`, not from `effectiveMm`. Therefore factors >1 raise effective water without raising the pumped/paid volume (finding **PA-03**).
- **Per-zone reality.** `zone.soilWaterMm` is written and surfaced in observation, but zone yield/stress at agronomy uses `field.zoneSoils?.[zone.id] ?? field.soil` and `zoneSoils` is not updated by irrigation, so VRI's real yield effect is the field-weighted mean, not differential zone water.
- **Fertigation.** `schedule_fertigation` creates both orders, returns each status, and returns the original `state` on fertilizer failure (clean rollback). Both are authenticated by `assertIrrigationOrderGates` (water rights, setbacks, failed infrastructure).
- **`NO_MANAGEMENT_ZONES`.** The guard exists and names `soil_test` + `samplingMode:'precision_grid'`, but in the default ruleset every opening field carries 2 `zones`, so `applyImageryPrescription`'s `zones` fallback is never empty; the guard is unreachable on standard opening fields (finding **PA6-03**).

## Stage verdict

**Partially functional.**

- Exposed / Reachable / Executed: yes — imagery order, freshness gate, prescription, VRI, irrigation, fertigation and work-order activation all exist.
- Effective: **fails** — imagery factors are uniform per field, not per zone; VRI accepts unverified caller factors and mints effective water (PA-03); `NO_MANAGEMENT_ZONES` is unreachable in the default ruleset (PA6-03).
- Observable / Recoverable: yes — stale imagery and pending soil tests are disclosed with enabling tools.
- Settled / Durable: yes — ledger posts per action; irrigation and fertilizer settle through the scheduler; VRI snapshot persisted.
- Repeatable: yes — readings can be re-ordered; VRI can be reset.

### Related findings

- **PA-03** (High): unverified caller zone multipliers up to 1.5 yield free effective water.
- **PA6-03** (Medium): imagery prescriptions are uniform across zones and `NO_MANAGEMENT_ZONES` is unreachable.
- **PA6-08** (Low): work-order tool description says orders stay proposed; current code auto-binds with `requireRunnable:true`.
