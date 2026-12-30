# Stage 11 — Rinsate, changeover, calibration and hygiene

## Scope

Sprayer calibration and rinse/changeover hygiene affect applied rate; an uncalibrated sprayer over-applies; an incompletely cleaned sprayer carries over the previous product; calibration and cleanout persist; changeover residue reaches quality or a violation; the agent can see and correct an out-of-tolerance sprayer.

## Stage verdict

**Partially functional** — the mechanics exist and are priced, but changeover depends on the caller naming the sprayer (SPRAY-08) and calibration is read from the wrong machine (SPRAY-09).

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tools | `manage_sprayer` (`register`, `clean`, `rinsate`, `notify`, `inventory`, `residue_test`, `status`); `calibrate_equipment kind=sprayer`; `manage_machinery`. | `tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; `tools/registry/machinery-logistics.ts#calibrateToolEntry` | source-verified |
| Changeover gate | `changeoverReason(state, sprayerMachineId, productId)` compares persisted `residueMode` with incoming `productMode`; mismatch returns `UNCLEANED_CHANGEOVER` with `enablingTool: manage_sprayer clean` unless `uncleanOverride`. | `engine/sprayer-hygiene.ts#changeoverReason`, `sprayChangeoverRefusal`; `tools/registry-work-orders.ts` lines 2117–2125 | source-verified |
| Residue write | `applySprayWorkOrder` → `recordSprayResidue` writes `residueProductId`/`residueMode` on the booked machine (auto-registering an unknown id). `uncleanOverride` calls `recordContamination` (seeded 45% contamination roll, capped efficacy debit 0.2). | `engine/crop-operations.ts#applySprayWorkOrder`; `engine/sprayer-hygiene.ts#recordSprayResidue`, `recordContamination` | source-verified |
| Cleanout | `cleanSprayer` clears residue + per-machine contamination for `CLEANOUT_COST_CENTS`, posts `crop_protection`/`cash`; a clean sprayer is a no-op; `drainSprayerForLayUp` clears residue at lay-up. | `engine/sprayer-hygiene.ts#cleanSprayer`, `drainSprayerForLayUp` | source-verified |
| Calibration | `calibrationOverdue('sprayer', ...)` treats a missing record as overdue; `sprayerOverapplyPct(true)` returns `UNCALIBRATED_SPRAY_OVERAPPLY_PCT`; settlement raises `appliedRateLPerAcre` and consumes extra chemical; `calibrate_equipment` stamps `calibrationDays['sprayer']`. | `engine/calibration.ts#calibrationOverdue`, `sprayerOverapplyPct`; `engine/crop-operations.ts` lines 896–912; `tools/registry/machinery-logistics.ts#calibrateToolEntry` | source-verified |
| Efficacy | `sprayEfficacyMultiplier` = storage efficacy × (1 − contamination); `sprayerCoverageFactor` from nozzle/pressure/boom/water; `sprayEfficacyForField` haircuts over-apply + overlap. | `engine/sprayer-hygiene.ts#sprayEfficacyMultiplier`, `storageEfficacyFactor`; `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField` | source-verified |
| Observation | `sprayerHygieneAlerts` published in observation; `manage_sprayer status` returns registered, residue, `lastCleanoutDay`, contamination by field, rinsate count, pollinator notices. | `engine/sprayer-hygiene.ts#sprayerHygieneAlerts`; `tools/registry/sprayer-hygiene.ts` | source-verified |
| Rinsate | `disposeRinsate(legal)` charges legal disposal or a seeded detection risk; `rinsateRecordIdFor` keyed per clock/machine. | `engine/sprayer-hygiene.ts#disposeRinsate`, `rinsateRecordIdFor` | source-verified |

## Trace summary

Calibration over-application is real and priced (extra chemical consumed, billed through `crop_protection` / `accounts_payable`), and changeover residue is real (blocking gate + contamination efficacy debit). Two defects: (1) `sprayerMachineId` is only resolved when the caller names the unit, so auto-bound orders skip changeover and write residue on the bound power unit (SPRAY-08); (2) settlement reads calibration from `order.lastMachineId ?? order.machineId` (the power unit) rather than the resolved sprayer, so a separate calibrated sprayer is treated as never calibrated and over-applies (SPRAY-09).

## Findings referenced

- SPRAY-08, SPRAY-09.
