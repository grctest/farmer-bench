# Stage 4 — Settings and calibration: best and worst

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

The 180-day sprayer interval, `sprayerOverapplyPct` 15%, `overlapWastePct` 7.5%, Night-time chemical waste posting to `crop_protection`, and the `SPRAYER_UNCALIBRATED` notice are all live. `calibrate_equipment` stamps an absolute ordinal so the clock persists across the year boundary. Two gaps: over-application is skipped on the order's completing tick (F-01), and the notice is passive with no enabling tool back to `calibrate_equipment` (F-05).

## Evidence matrix

| Gate | Evidence | Exact source symbols / lines | Class | Result |
|---|---|---|---|---|
| Exposed | `calibrate_equipment` registered once (machinery, `M/A/E`), provider-visible, closed schema exposes `kind`, `machineId`, `workerId` | `tools/registry/machinery-logistics.ts:41-179`; `tools/registry.ts:380-441`; `tools/input-schema-fallbacks.json#tools.calibrate_equipment` | source-verified | Pass |
| Reachable | Any owned machine can be calibrated; `kind` validated against `CALIBRATION_KINDS`; named worker must exist, be employed, uninjured, fatigue < 90 | `tools/registry/machinery-logistics.ts:50-142` | source-verified | Pass |
| Executed | `calibrate_equipment` stamps `calibrationDays[kind] = dayOrdinal(year,day)` and consumes worker hours via `updateWorkerDay`; Night machinery system calls `applyCalibrationConsequences` | `tools/registry/machinery-logistics.ts:143-176`; `engine/machinery-system.ts:297, 620-716` | source-verified | Partial (completion-tick skip) |
| Effective | Overdue sprayer: `sprayerOverapplyPct(true)=0.15`, `overlapWastePct(true)=0.075`, `extraL = hours × areaRateAcH × rateLPerAcre × (0.15+0.075)`, waste cents debited to `crop_protection` and credited to cash; fuel uplift 5% via `calibrationFuelUpliftPct` | `engine/calibration.ts:180-184, 238-245, 257-269`; `engine/machinery-system.ts:645-689, 473-478` | source-verified | Partial |
| Observable/recoverable | `SPRAYER_UNCALIBRATED` notice message states both percentages; `get_machinery_status` returns `calibrationDays`; `CALIBRATION_STATUS` notice nightly | `engine/machinery-system.ts:679-688, 334-353`; `tools/registry/machinery.ts:288` | source-verified | Partial — no enablingTool (F-05) |
| Settled/durable | Waste posting balanced; `calibrationDays` persisted as absolute ordinal; `nextDueDay/nextDueYearIndex` returned | `engine/effects.ts#applyEffects`; `tools/registry/machinery-logistics.ts:152-175`; `engine/state/invariants.ts:896-905` | source-verified | Pass |
| Repeatable/economical | 180-day interval gives two due dates within a 365-day horizon (day 1 → 181 → 361); worker hours from `CALIBRATION_WORKER_HOURS.sprayer = 1`; no caller-controlled interval | `engine/calibration.ts:46-63, 202-230` | source-verified | Pass |

## Complete trace

- **Public tool/action + exact schema.** `calibrate_equipment` (machinery, action `calibrate`, `M/A/E`); provider keys `machineId`/`machine_id`, `kind`, `workerId`/`worker_id`, `operatorId`, `operator`. Valid `kind` values: `planter`, `sprayer`, `combine`, `tyres`. Without `kind`, the tool only adds +1 condition (`tools/registry/machinery-logistics.ts:64-75`) — not a calibration.
- **Registration / availability predicate.** `calibrateToolEntry` appended once at `tools/registry/machinery.ts:841`; no placeholder/availability predicate; phase `M/A/E`.
- **Handler.** `invoke` (`tools/registry/machinery-logistics.ts:50`) resolves the machine, validates `kind`, optionally charges a hired worker 1 hour with 1.5× overtime, stamps `calibrationDays[kind]` with `dayOrdinal`, returns `nextDueOrdinal = now + CALIBRATION_INTERVAL_DAYS[kind]` (180 for sprayer).
- **Engine mutation.** `engine/calibration.ts#calibrationOverdue:202-230` returns true when no record exists or `currentOrdinal - last >= 180`; `#sprayerOverapplyPct:238-240`, `#overlapWastePct:242-245`, `#calibrationFuelUpliftPct:257-269` (sprayer overdue adds 5% burn). `engine/machinery-system.ts#regimeFuelUplift:465-490` folds the sprayer uplift into `machineFuelBurnL`.
- **Scheduler/Night caller.** `applyCalibrationConsequences` (`engine/machinery-system.ts:620-716`) is **private** and called once from `createMachinerySystem.run` at `:297`. It requires `order.status === 'active'`, `lastProgressTick === clock.ticks`, `machineId !== null`, `effectData.kind === 'spray_field'` and `overdue('sprayer')`. It posts the waste and calls `addNoticeOnce` with code `SPRAYER_UNCALIBRATED`. **F-01:** completed orders have `machineId: null` and `status: 'complete'` (`engine/scheduler/work-orders.ts:1100-1111`), so the consequence never fires for a single-tick spray pass.
- **Persisted state + invariants.** `MachineState.calibrationDays: Partial<Record<CalibrationKind, number>>` (declared in `engine/calibration.ts` consumers / `engine/machinery.ts:45-55`); absolute ordinals persist across ticks and years; ledger entries persist via `applyEffects`.
- **Observation/alert.** `NOTICE-SPRAY-CALIBRATION-${year}-${day}-${orderId}` with message quoting 15% over-application and 7.5% overlap waste; `engine/observe-views.ts:2212-2236` projects notices and attaches `enablingTool` only when `noticeEnablingTool(code)` returns one. `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts:1495-1547`) has **no** `SPRAYER_UNCALIBRATED` entry, so it is passive and droppable (F-05).
- **Ledger/NAV settlement.** `crop_protection` debit / `cash` credit for waste (`engine/machinery-system.ts:660-677`); NAV falls through cash; no separate calibration asset.
- **Exact source symbols.** `engine/calibration.ts#CALIBRATION_KINDS:35-40`, `#CALIBRATION_WORKER_HOURS:46-53`, `#CALIBRATION_INTERVAL_DAYS:56-63`, `#calibrationOverdue:202-230`, `#sprayerOverapplyPct:238`, `#overlapWastePct:243`; `tools/registry/machinery-logistics.ts#calibrateToolEntry:41`; `engine/machinery-system.ts#applyCalibrationConsequences:620`, `#regimeFuelUplift:465`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495`; `engine/observe-views.ts:2212-2236`.
- **Evidence class.** **source-verified**; `CALIBRATION_INTERVAL_DAYS.sprayer = 180` is also **committed-artifact** only insofar as it is pinned in source (no external calibration table). No **runtime-probed** claim.

## Notes / caveats

- `calibrationOverdue` treats a machine with no sprayer record as **never calibrated**, so the debit bites from the first spray pass — source-verified, not runtime-probed.
- The notice is **not** a dead string: it has a real caller, a real waste posting, and a real message. The gap is discoverability/recovery, not existence.
- Cost interpretation: the waste is charged at the inventory lot's `valueCents / quantity` (`unitValueCents`, `engine/machinery-system.ts:718-729`); if no matching `L` lot exists, `unitCents === null` and the cash waste is skipped while the notice still posts.
