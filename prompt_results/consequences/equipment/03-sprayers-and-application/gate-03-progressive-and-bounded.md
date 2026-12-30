# Gate 3 — Progressive and bounded

**Evidence class: source-verified.**

## Declared clamps and integer settlement

| Quantity | Clamp / bound | Symbol |
|---|---|---|
| Contamination efficacy debit | `0..CONTAMINATION_EFFICACY_CAP(0.2)` per field and per machine-field; random 0.06–0.14 per hit, 45 % chance | `sprayer-hygiene.ts#recordContamination`, `#contaminationFactor` |
| Residue refusal threshold | `RESIDUE_REFUSAL_THRESHOLD=0.1` (below 0.2 cap so severe debit can reach refusal) | `sprayer-hygiene.ts#sprayResidueRefusal` |
| Storage shelf-life efficacy | `max(0.5, 1 - (age-1)/180)` per lot, quantity-weighted | `sprayer-hygiene.ts#storageEfficacyFactor` |
| Overall spray efficacy | `storageFactor × (1 − contamination)`, rounded to 3 dp | `sprayer-hygiene.ts#sprayEfficacyMultiplier` |
| Calibration over-application | 15 % (`UNCALIBRATED_SPRAY_OVERAPPLY_PCT`); overlap waste 7.5 % without RTK | `calibration.ts#sprayerOverapplyPct`, `#overlapWastePct` |
| Calibration fuel uplift | +5 % sprayer, +8 % tyres, capped total 1.0 (`100 %`) | `calibration.ts#calibrationFuelUpliftPct` |
| Coverage loss from setup | `sprayerCoverageFactor` floor 0.4 (out-of-band pressure/boom/volume/speed → 0.5 per strand) | `application-constraints.ts#sprayerCoverageFactor` |
| Drift deposit loss | `driftDepositionFactor` ∈ [0,1], `cos²` taper, distance decay | `weather.ts#driftDepositionFactor` |
| Rain wash-off | `SPRAY_WASHOFF_MAX_PCT=0.35`, `SPRAY_WASHOFF_RAIN_CAP_MM=20` | `crop-interventions.ts#sprayRainWashoffFactor` |
| Sub-label dose | `SUB_LABEL_RATE_SHARE=0.85`; under-dose adds `RESISTANCE_UNDERDOSE_INCREMENT=0.15` | `application-constraints.ts#subLabelRateOutcome` |
| Resistance factor | 0..1 clamp; same-mode trip at 2 uses; `+0.06` per same-mode pass; `+0.1×(streak−1)` | `application-constraints.ts#resistanceStampAfterPass`, `#resistanceFactorAfterSpray` |
| Cross-field resistance carry | `CROSS_FIELD_RESISTANCE_CARRIER_SHARE=0.2`, cap 0.3 | `application-constraints.ts#crossFieldResistanceUplift` |
| Spray damage | `sprayDamageForDeposit`, cap 0.5; `SPRAY_OVER_RATE_TRIGGER` | `spatial-nutrients-spray-health.ts` |
| Herbicide carryover | `+rate/maxRate×0.25` (+0.1 if under-dosed), clamped 1.0 | `crop-operations.ts#applySprayWorkOrderCore` |
| Machine wear per pass | `min(5, hours×wearFactor×0.1×weather×(1+overload))` | `machinery.ts#applyMachineWear` |
| Breakdown probability | `breakdownHazard` standalone cap 0.25; `machineBreakdownProbability` total cap 0.6 | `machinery.ts#breakdownHazard`, `#machineBreakdownProbability` |
| Cold exposure | `machineColdExposureLossPct` ≤ 8 points/night, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP=6` | `machinery.ts`, `machinery-system.ts` |
| Fire loss | `MACHINE_FIRE_LOSS_BY_SEVERITY` 15/25/35 points; downtime 5 days | `machinery.ts#machineFireLossPct`, `#applyMachineFireDamage` |
| Spill | `MACHINE_SPILL_MAX_L=50`; containment 2800c; cleanup 3600c + 15c/L | `machinery.ts#recordMachineSpill`, `#machineSpillCleanupQuoteCents` |
| Rinsate disposal | legal 1500c; illegal 1500c + 25 000c fine at 25 % detection | `sprayer-hygiene.ts#disposeRinsate` |
| Cleanout | 4000c (`CLEANOUT_COST_CENTS`), worker hours 0.5, water 200 L | `sprayer-hygiene.ts#cleanSprayer` |
| Pesticide storage | 1200c/L, shelf-life default 365 days | `sprayer-hygiene.ts#inventoryPesticide` |
| Pollution liability | per-tick accrual cap `WASTE_NIGHT_LIABILITY_CAP_CENTS=50_000`; reportable threshold `SPILL_REPORT_THRESHOLD_QUANTITY=1` | `waste-system.ts` |
| Records caps | 12 machines, 24 rinsate/spill/storage, 12 pollinator notices; FIFO slice | `sprayer-hygiene.ts` |

## Progressive degradation chain (source-verified)

1. `calibrate_equipment` skipped → `calibrationOverdue('sprayer')` true from day 1.
2. Night pass stamps `overapplyPct=0.15`, `overlapPct=0.075` on the active spray order and posts a once-per-order-day `crop_protection`/`cash` waste debit.
3. Completion (`applySprayWorkOrderCore`) applies `appliedRateLPerAcre = rate × (1+overapply)` → `subLabelRateOutcome` → resistance increment, plant-back, `herbicideCarryover`, `sprayDamage` above 1.5×, `weedSeedbank` uplift, `sprayApplications` increment; `sprayEfficacyForField` applies `overapplyPct + overlapPct` haircut (cap 0.5) the agronomy pass reads.
4. `fieldMoaResistance` accrues; the `spray_field` `sprayThresholdBlock` refuses a further same-mode pass once resistance reaches the gate (`RESISTANCE_SPRAY_GATE = 0.9`).
5. Drift/rain/washoff reduce `sprayCoverageEfficacy`; low efficacy adds `weedSeedbank` and a `resistanceBump` (+0.05) which disables the next pass.

## Integer settlement

All money paths tested by inspection use integer cents (`Math.round`) and cannot go negative:
- `crop-operations.ts#applySprayWorkOrderCore` shortfall posting guard prevents negative inventory; `accounts_payable` credit when the deposit exceeds on-hand lots.
- `sprayer-hygiene.ts#pay` returns state unchanged when `costCents <= 0`.
- `machinery-system.ts` spill/fire/leak postings use `onceKey` and defer when cash is short (notice `SPILL_CONTAIN_DEFERRED`/`MACHINE_FIRE` deferred).
- `maintenance`/`repair` quotes are integer cents via `repairQuoteCents`.

## Bounds concerns (source-verified)

- `sprayEfficacyForField` reads only the **most recent** completed `spray_field` order (`state.workOrders.findLast`) — earlier under-dosed/contaminated passes are not reflected once a later pass completes (F-10).
- `recordContamination` can be triggered on an `uncleanOverride` even when the world is dirty; cap 0.2 prevents unbounded compounding — bounded, but repeated overrides can pin at 0.2.
- `sprayerCoverageFactor` is bounded but the caller-supplied `windKph` in the setup object is **not** used by the completion path (`applySprayWorkOrderCore` builds `setupFactor` without `windKph`); wind deposits use `driftDepositionFactor` instead.

## Outcome

**Met.** Effects are progressive and explicitly clamped, with integer-cent settlement and once-keyed postings.
