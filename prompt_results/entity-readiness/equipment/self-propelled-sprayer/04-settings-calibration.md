# Stage 4 — Settings and calibration: best and worst

**Stage verdict: Partially functional.** The 180-day sprayer clock, 15% over-application and 7.5% overlap waste, the `SPRAYER_UNCALIBRATED` notice, and the efficacy haircut are live and posted to crop_protection/crop state. Two gaps: overlap waste is a one-time RTK install with no lapse (SP-05), and the priced waste is not reconciled to a matching inventory debit (SP-10).

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Calibration kinds + interval | `engine/calibration.ts#CALIBRATION_KINDS` (#39) includes `sprayer`; `#CALIBRATION_INTERVAL_DAYS` (#76) `sprayer: 180` | Confirmed — `source-verified` |
| Tool resets clock | `tools/registry/machinery-logistics.ts#calibrateToolEntry` (#112) requires a catalog-applicable kind, refuses laid-up/frozen, stamps `calibrationDays[kind] = dayOrdinal(now)` (#277–283) and reports `nextDueOrdinal = now + CALIBRATION_INTERVAL_DAYS[kind]` (#287–289) | Confirmed — `source-verified` |
| Over-application / overlap | `calibration.ts#sprayerOverapplyPct` (#329) returns `UNCALIBRATED_SPRAY_OVERAPPLY_PCT=0.15` (#272); `#overlapWastePct` (#348) returns `LAPSED_OVERLAP_WASTE_PCT=0.075` (#275) | Confirmed — `source-verified` |
| Night consequence | `machinery-system.ts#applyCalibrationConsequences` (#1215), called in the unconditional machinery pass (#665), computes `extraL = hours × areaRateAcH × rateLPerAcre × (errorPct+overlap)`, posts `crop_protection`/`cash` waste once per day/order, emits `SPRAYER_UNCALIBRATED`, and stamps `overapplyPct`/`overlapPct` onto the order `#1462-1476` | Confirmed — `source-verified` |
| Notice not dead | `engine/observe-alerts.ts:4430` maps `SPRAYER_UNCALIBRATED → calibrate_equipment`; `buildObservation` publishes notices/alerts | Confirmed — `source-verified` |
| Efficacy reaches crop state | `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` (#6) haircuts base efficacy by `min(0.5, overapplyPct+overlapPct)`; `engine/agronomy.ts:1645` consumes it | Confirmed — `source-verified` |
| Overlap lapse | `machinery-system.ts:1263-1266` feeds `overlapWastePct(!rtkInstalled)` from a one-time `configure.installedOptions.includes('guidance_rtk_kit')` factory option (`machinery.ts#MACHINE_FACTORY_OPTIONS` #1256, 120,000¢); no lapse/expiry stamp exists | **SP-05 (Medium, open)** — `source-verified` |
| Inventory reconciliation | Night pass posts cash waste but never debits the chemical inventory lot; `crop-operations.ts#applySprayWorkOrderCore:889-942` debits inventory at the applied rate, which may double-charge the overapply share and omits the overlap share | **SP-10 (Low, open)** — `source-verified` |

## Complete trace

- **Public tool / schema.** `calibrate_equipment` at order 112 in `registry/machinery-logistics.ts`, phase M/A/E, hand-written/fallback schema admits `machineId`, `kind`, `workerId`, `dry_run`; `spray_field` carries optional ticket/setup/nozzle/pressure keys.
- **Registration / availability.** Single registration; no `prerequisite`; gated by machine applicability (`CALIBRATION_NOT_APPLICABLE`), lay-up (`MACHINE_LAID_UP`) and freezing (`FROZEN_GROUND`).
- **Handler → engine mutation.** `calibrateToolEntry` accrues `CALIBRATION_WORKER_HOURS` through the labour path and writes `machine.calibrationDays[kind]`.
- **Scheduler / Night caller.** `machinery-system.ts#createMachinerySystem.run` calls `applyCalibrationConsequences` on every tick for orders with `lastProgressTick === clock.ticks` and status active/complete; `applySprayWorkOrderCore` applies the stamped over-rate to crop damage/carryover/resistance.
- **Persisted state / invariants.** `machine.calibrationDays`, `workOrders[].effectData.{overapplyPct,overlapPct}`, `field.cropStand` quality/resistance, `ledger` crop_protection posting, notices; `state/invariants.ts#assertFieldChemicalState` bounds resistance/carryover.
- **Observation / alert.** `SPRAYER_UNCALIBRATED` notice (with enabling tool), efficacy multiplier in crop state; `get_machinery_status` does not expose the countdown directly but notices disclose it.
- **Ledger / NAV settlement.** One `crop_protection`/`cash` waste posting keyed `NOTICE-SPRAY-CALIBRATION-<year>-<day>-<order>`; replay guarded by `addNoticeOnce` + `alreadyPosted`; inventory debit path is stage 2's applied-rate debit (SP-10 gap).
- **Exact source symbols.** `calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#sprayerOverapplyPct`, `#overlapWastePct`; `machinery-system.ts#applyCalibrationConsequences`; `agronomy-spray-efficacy.ts#sprayEfficacyForField`.

## Findings and resolution notes

- **SP-05 (Medium, open)** — a 120,000¢ one-time RTK kit permanently zeroes the 7.5% overlap waste; the documented "lapsed RTK" worst case has no persisted lapse state or interval. `source-verified`.
- **SP-10 (Low, open)** — overlap waste is priced in cash without an inventory debit, and the overapply share can be charged through both the inventory applied-rate debit and the Night cash-waste posting. `source-verified`.
- **Resolved since prior audit:** the "over-application/overlap notice-only" claim — `applyCalibrationConsequences` now posts real crop_protection cash and stamps efficacy consumed by `sprayEfficacyForField` (`source-verified`); `calibrate_equipment` is not a silent no-op.
- Out-of-scope note: `CALIBRATION_KINDS` covers 12 kinds and a bare tractor with no paired implement has no routine; this does not affect `sprayer_self_propelled`, whose `sprayer` kind is applicable.
