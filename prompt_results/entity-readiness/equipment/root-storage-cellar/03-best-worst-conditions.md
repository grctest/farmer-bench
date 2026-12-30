# 3. Best and worst conditions

## Verdict: Partially functional

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Potato cure 13–16 °C for 10–14 days | FAIL | No cure phase exists. `potatoCureOutcome` (`crop-quality.ts:161`) sets `curingDays` (5/8/14/21 from soil temp); it is only used as the default `clampHoldDays` (`storage.ts:3204`). `advanceStoredCropQuality` (`crop-quality.ts:1319`) has no cure branch; `rootCellarConditionMultiplier` (`:1245`) penalises any temp > 10 °C, so curing at the catalog's 10–15 °C is priced as warm holding. **RC-02** |
| Hold band 4–10 °C, 90–95 % RH | PASS | `rootCellarConditionMultiplier` computes `warm = max(0, T-10)*0.12`, `cold = max(0,4-T)*0.04`, `dry = max(0,90-RH)*0.02`; neutral at 7 °C/92 % when omitted. |
| Storability 0.45–0.95 and 1–12 % / 30 d applied | PASS | `potatoCureOutcome` clamps storability 0.45–0.95 and derives `storageLossPctPer30Days`; `advanceStoredCropQuality` computes `idealMonthlyLoss = clamp((1-storability)*30, 0.01, 0.12)`, multiplies cellar/ clamp/condition/ventilation factors (cap 0.6) and applies `1-(1-monthly)^(elapsed/30)` to cwt and `valueCents`. |
| Sugar-beet clamp 10–30 days | PASS (band collapsed) | `clampHoldDays` validated integer 10–30 (`storage.ts:3206`, `INVALID_CLAMP_HOLD_DAYS`); default `round((240+720)/48)=20`; `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` 1/1.8/2.4/3 and sucrose/tare decay (`crop-quality.ts:1675-1700`). **RC-04** for the collapsed window. |
| Worst case warm/dry/freezing changes decay | PASS (caller-driven) | Condition multipliers change real loss; frost exposure (`applyRootFrostExposure`) shrinks unprotected lots on a `frost` event. But the temperature/RH/ventilation values themselves are caller-reported (**RC-01**). |
| Observation publishes cure progress, temp, humidity, next tool | PARTIAL | `get_storage_status` lot rows publish `storability`, `curingDays` (planned, not remaining), `storageLossPct`, `holdingTempC`, `holdingRhPct`, `ventilationOn`, `clampCondition`, `elapsedHoldingDays`, `holdingWindowDays`. `buildObservation` publishes `rootLotQuality` (clampDays, clampHoldDays, frostProtected, storageLossPct, sugar/tare) and `rootHolding` alerts with `enablingTool: 'sell_spot'`. No remaining-cure countdown. |

## Complete trace

- Night callers: `engine/agronomy.ts:2401` (`advanceStoredCropQuality`) and `:2409` (`applyRootFrostExposure`) inside the Night slot; `runTick` reaches it (`engine/tick.ts`).
- Persisted: `InventoryStorageQualityState.storability`, `storageLossPct`, `curingDays`, `holdingTempC`, `holdingRhPct`, `ventilationOn`, `clampCondition`, `cellarRotPct`.
- Grade: `regradedRootGrade(lot.grade, targetLoss)` inside `advanceStoredCropQuality`.
- Sale effect: `rootStorageSettlementDock` (`market-sale-paths.ts:201`) caps the payable on `storageLossPct`/`cellarRotPct`/`clampCondition`.
- Alerts: `rootHoldingAlerts` (`crop-quality.ts:441`), `clampOverrun` (`observe.ts:688`), `ROOT_FROST_EXPOSURE` notice → `configure_root_store`.

## Findings

- **RC-01** (High) — caller-reported climate drives decay.
- **RC-02** (High) — no cure phase; cure temperature penalised.
- **RC-04** (Medium) — holding window collapsed to 11 d / 20 d.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: decay math is live; cure phase absent
