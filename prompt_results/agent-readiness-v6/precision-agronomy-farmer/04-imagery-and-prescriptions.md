# Stage 4 - Imagery and prescriptions

Does a fresh imagery reading change real per-zone rates, do stale readings fail
safely, and does VRI settlement charge what it delivers?

**Stage verdict: functional with one High caller-trust defect** (PA-03).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_irrigation`, `schedule_fertigation` each registered once (`imagery.ts` tools; `crop-animal-expansion.ts:252,293,348`) | source-verified | pass |
| Reachable - imagery | catalog product id, record cap 12, cash before posting (`orderImagery`) | source-verified | pass |
| Executed - imagery | noisy bounded vigour/moisture/nitrogen from field truth, `noiseScale = baseNoise * (1 + cloudRisk) * weatherSensorMultiplier`, confidence published, expiry `addInfoDays(revisitDays)`, ledger `professional_fees`/`cash` (`orderImagery`) | source-verified | pass |
| Effective - freshness | `applyImageryPrescription` rejects an expired reading with `PRECONDITION_FAILED` and `enablingTool: order_imagery` (`imageryFresh`) | source-verified | pass |
| Effective - zones | zones come from `field.managementZones` or realism `field.zones`; none returns `NO_MANAGEMENT_ZONES` naming `soil_test` + `samplingMode: precision_grid` (`imagery.ts:295`) | source-verified | pass |
| Executed - prescription | `setVariableIrrigation` writes per-zone factors from `imageryAdvice` and posts a $450 labour charge (`PRESCRIPTION_COST_CENTS`) | source-verified | pass |
| Effective - per-zone settlement | `water-rights.ts:1835` settles each zone (`settleVariableIrrigation`), applies delivery factors, records zone soil water and a `vriSettlement` seam | source-verified | pass |
| Effective - irrigation scheduling | `schedule_irrigation` advises from a noisy moisture reading (`sensorIrrigationAdvice`; a probe narrows error, hidden moisture never revealed) and creates an irrigation work order; `schedule_fertigation` books irrigation + fertilizer orders atomically with per-order scheduler status | source-verified | pass |
| Caller trust - VRI | `set_variable_irrigation` accepts caller `rates[]` factors `0.5..1.5` (<=6 zones) with no evidence, no cost and no normalisation; settlement computes `effectiveMm = appliedMm * factor` while water volume, right usage and energy are charged on `appliedMm` (`variable-irrigation.ts#setVariableIrrigation`, `#settleVariableIrrigation`; `water-rights.ts:1835-1910`) | source-verified | **fail - PA-03** |
| Observable / recoverable | `imageryAlerts` names `order_imagery` before and after expiry; VRI rejects unknown zones/duplicates/out-of-bounds | source-verified | pass |
| Settled / durable | orders, expiry dates, factors and settlements persist; charges post once | source-verified | pass |

## Trace

- Public tools: `order_imagery fieldId productId`, `get_imagery_status`,
  `apply_imagery_prescription orderId`, `set_variable_irrigation fieldId rates[]`,
  `schedule_irrigation`, `schedule_fertigation`.
- Handler: `orderImagery`/`applyImageryPrescription` (`src/farmbench/engine/imagery.ts`),
  `setVariableIrrigation` (`variable-irrigation.ts:136`), irrigation work order.
- Engine mutation: `extendedSystems.imagery.orders`, `field.variableIrrigation`,
  `field.vriSettlement`, `field.zones[].soilWaterMm`, `field.soil.waterMm`, water
  right `usedMl`, `irrigationEvents`, ledger.
- Scheduler/Night: irrigation/fertilisation work orders execute through the
  scheduler; irrigation settlement in `src/farmbench/engine/water-rights.ts:1800-1920`.
- Observation: imagery alerts; field status VRI settlement.
- Ledger/NAV: imagery and prescription fees to `professional_fees`/`labor`;
  irrigation energy to utilities; water rights usage is a real resource draw.

## PA-03 (High) summary

A caller can post `factor: 1.5` on every zone with no measurement and then receive
50% more root-zone water than the charged applied depth (the code never normalises the
acreage-weighted factor to 1). Because water-right volume and energy are charged on
`appliedMm`, this is a free water/yield gain from a caller-supplied value. See
`findings-and-fixes.md#PA-03`.
