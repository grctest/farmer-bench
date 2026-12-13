# Gate 8 — Valued and refused correctly

Downgraded grade, stressed herd and damaged structures price through the same sale/insurance gates; caller relief is not accepted. Evidence class: **source-verified**.

| Case | Verdict | Evidence |
|---|---|---|
| Frost/hail/heat loss reaches harvest grade | **Pass** | `harvestGradeForCrop`, `harvestQualityOverlay`, `rootFrostExposureLossPct`/`applyRootFrostExposure` called from agronomy, `effectiveGradeForLot` at every grain outlet; grade ladder only moves down |
| Stressed herd reaches sale gate | **Pass** | `herdWelfare` → `welfarePremiumMultiplier`; `livestockSaleGate` reads health/withdrawal/quarantine; `processorDeliveryAcceptance` reads welfare |
| Damaged structure prices lower | **Pass** | `applyStructureWeatherDamage` writes condition + resale together; `computeNav` prices the pair once |
| Insurance consumes the same loss | **Pass** | `report_crop_loss` needs a real event and acreage report; `cropClaimReadiness`; `indemnityCentsFromPolicy`; `preventedPlantingClaimKey`/`PaidKey` |
| Caller weather/grade override ignored | **Pass at settlement** | `weatherForStateRead` from state; grazing rotation echoes caller `tMinC` as ignored; irrigation `resolveWaterCallerInputs` refuses asserted grade/price; `callerAttestationIgnoredArgs` drops listed attestation keys |
| Forecast cannot be spent as fact | **Pass** | forecast helpers are pure; advice tools stage requests with lag; no mutation path takes a forecast as weather |
| Frost gate and settlement agree | **Fail under non-neutral regime** | F10-03: `frostHarvestGateForField` (`water-operations.ts:287`) uses `dailyWeather(seed, day)` while `settleFieldWeatherAndSoil` resolves `weatherForField` with `state.climate` (`agronomy-field-weather.ts:132-143`) and `applyClimateRegime` shifts `tMinC` by ±2 °C |

## Bypass attempts

- Relabel a damaged lot: the canonical grade readers use persisted lot truth, not the caller label (`settledLotPriceCents` overrides `rawGrade` from DON/germination/bruise/moisture).
- Year rollover: no reset found (gate 5).
- Replant reset: a new stand is possible but the failed stand stays in history and late-start fitness still applies (`field-history.ts`).
- Ownership transfer: parcels/machines carry state; no transfer path resets weather damage found.
- Insurance claim after loss: capped and keyed; no windfall.

## Verdict

Gate 8 passes except for the frost-gate/settlement parity break (F10-03).
