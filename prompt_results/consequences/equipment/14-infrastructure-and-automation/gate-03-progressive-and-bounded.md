# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | All Gate 1 mutations plus the writes that expose progression: `get_infrastructure_status`, `get_drainage_status`, `get_power_status`, `get_automation_status`, `get_sensors`. |
| Registration/availability predicate | Progress runs on Night ticks and on each mutation; no caller can set overdue/condition/drift directly (`register_infrastructure_asset` ignores and echoes `conditionPct`, `dueDay`, `repairCostCents`; `buy_sensor`/`buy_automation` take catalog ids only). |
| Handler | Same handler groups as Gate 1. |
| Engine mutation | `infrastructureOverdueDays` grows as `(yearIndex - origin) * 365 + day - dueDay`, never clamped; the failure hazard consuming it is clamped: `inspectInfrastructureAsset` risk `min(0.95, (100-condition)/100*0.3 + overdue*0.002)`, `advanceInfrastructureNight` `min(0.9, (100-condition)/100*0.2 + overdue*0.002)`. Storm damage is capped at `MAX_STORM_STRUCTURE_DAMAGE_PCT` 40 per event; flood exposure at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` 15 plus `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` 10; failed storage spoilage at 2x; generator reserve burns at `generatorNightFuelLitres`; outage at `MAX_OUTAGE_DAYS` 30. |
| Scheduler/Night caller | `runNightAutomations`; `advancePowerNight`; `advancePredationNight`; `advanceSensorDriftNight`; `translateDrought`-free energy settlement at day 365. |
| Persisted state | Unbounded-but-integer `dueDay` debt implied by stamps; condition 0..100; `drift` 0..1; `outageDaysRemaining` 0..30; `generatorFuelL` >= 0; energy meter fields bounded by invariants (`invariants-extra.ts#assertDiversifiedState`). |
| Observation/alert | Overdue days and service factor in `get_infrastructure_status`; low reserve alert under two nights; drift notice; pump-dependent notice. |
| Recovery action | Repair resets condition to 100 and inspection origin; recalibration lowers drift; refuel restores reserve; retire discharges decommission. |
| Buyer/disposal gate | Condition-scaled sale quotes; NAV reads the same condition. |
| Ledger/NAV settlement | Integer cents only; every posting goes through `postLedgerEntry` (balanced). NAV falls with condition through `infrastructureAssetNavValueCents` and the structures basis. |
| Exact source symbol | `infrastructure-service.ts#infrastructureOverdueDays`; `infrastructure-assets.ts#inspectInfrastructureAsset`, `#advanceInfrastructureNight`, `#failedAssetStamp`, `#accumulatedStormDamagePct`; `sensor-irrigation.ts#accrueSensorDrift`; `power-system.ts#generatorFuelLitres`/`#advancePowerNight`. |
| Evidence class | source-verified |

## Progression and clamps

- **Overdue debt** grows without a hard state cap, but its *consequence* is saturating: the risk term is clamped at 0.9 (Night) / 0.95 (inspection), and `failed` stops further failure rolls for that asset. A repaired asset restarts from `lastInspectedYearIndex` at full condition.
- **Condition** only falls: storm (<= 40/event, once per event id), flood (<= 15 or 25 with runoff, once per event id), monthly structure wear, annual drainage decay (`advanceDrainageNight` passes `years: 1` on day 1 to `tile-drainage.ts#drainageNightEffects`), and automation wear (1 point per executed Night). Repair is the only raise.
- **Drift** accrues `SENSOR_DRIFT_ACCRUAL_PER_DAY` 0.02 per elapsed day, clamped to 1; recalibration retains 25%.
- **Outage** is bounded to 30 days (`MAX_OUTAGE_DAYS`) and fuel cannot go negative; burning is `ceil(min(generatorKw*0.05, fuel))` with a 1 L floor.
- **Energy** output is bounded by installed capacity, performance ratio, condition factor and season weather; revenue is floored at the contracted floor and never exceeds the metered contracted kWh at the catalog tariff.

## Verdict

**PASS.** Every decay, debt and risk term is either state-bounded or consequence-clamped with integer settlement (source-verified).
