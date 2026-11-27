# Stage 4 — Settings and calibration

**Stage verdict:** Partially functional. The 180-day sprayer interval, overdue predicate, 15% over-application, 7.5% overlap waste, cash waste posting and `SPRAYER_UNCALIBRATED` notice are all live and source-verified, and `calibrate_equipment` stamps the debit and consumes worker hours. But the consequence is posted **only against the machine bound as `order.machineId`**; when the sprayer is the attached implement (the intended tractor-fed configuration) its calibration never fires, and over-application never reaches crop efficacy/pest/yield.

**Evidence class:** source-verified; the `@intentional-unwired` comment in `calibration.ts` is classed as stale source text, contradicted by live callers (SPS-60-12).

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 4.1 | Sprayer calibration kind and 180-day interval (vs planter 365) | source-verified | `calibration.ts#CALIBRATION_KINDS:35-40`, `#CALIBRATION_INTERVAL_DAYS:56-63` | Exposed | Pass |
| 4.2 | Overdue predicate treats never-calibrated as overdue | source-verified | `calibration.ts#calibrationOverdue:202-230` | Reachable | Pass |
| 4.3 | Overdue sprayer posts 15% over-application + 7.5% overlap waste cash and `SPRAYER_UNCALIBRATED` | source-verified | `calibration.ts#UNCALIBRATED_SPRAY_OVERAPPLY_PCT:181`, `#LAPSED_OVERLAP_WASTE_PCT:184`, `#sprayerOverapplyPct:238`, `#overlapWastePct:243`; `machinery-system.ts#applyCalibrationConsequences:620-689` | Effective | Pass **only if sprayer is `order.machineId`** — SPS-60-01 |
| 4.4 | `calibrate_equipment` stamps calibrationDays[kind], consumes worker hours, posts nothing to cash | source-verified | `machinery-logistics.ts#calibrateToolEntry:41-169` (`stamped` at :143-149) | Executed | Pass |
| 4.5 | Freshly calibrated sprayer applies the labelled rate (no waste) | source-verified | derived from 4.2 + `applyCalibrationConsequences` overdue guard at `machinery-system.ts:645-649` | Effective | Pass |
| 4.6 | 1 h calibration cost posts once per interval | source-verified | `calibration.ts#CALIBRATION_WORKER_HOURS.sprayer:50` (=1); `calibrateToolEntry:102-142` charges labour via `updateWorkerDay`; no ledger cash posting for owner | Settled | Pass (labour, not cash) |
| 4.7 | Consequence requires `machine.calibrationDays` on the **bound machine** | source-verified | `machinery-system.ts:637-644` (finds `order.machineId`; `if machine.calibrationDays === undefined continue`) | Effective | **Fail** — SPS-60-01 |
| 4.8 | Over-application/overlap do not reach crop efficacy/pest/yield | source-verified | `agronomy-spray-efficacy.ts#sprayEfficacyForField:5-23`; `agronomy.ts#fieldPestQuality:424-489` (no calibration input); no `overapply` reference in crop-operations/crop-completion/agronomy | Effective | **Fail** — SPS-60-04 |
| 4.9 | `SPRAYER_UNCALIBRATED` notice carries no enabling tool | source-verified | `machinery-system.ts:679-688`; `observe-alerts.ts:1533` maps only SPRAY_STOP_BREACH | Observable | **Fail** — SPS-60-11 |
| 4.10 | Stale `@intentional-unwired` comment contradicts live callers | source-verified | `calibration.ts:2` vs `machinery-system.ts:6-9,297,620-651` | Repeatable | **Fail** — SPS-60-12 |

## Full end-to-end trace

**Public tool/action + exact schema.** `calibrate_equipment` (domain `machinery`, action `calibrate`, phase `M/A/E`, order 69) takes `machineId`, `kind` (`planter|sprayer|combine|tyres`), optional `workerId`/`operatorId` (`machinery-logistics.ts:41-49,95-102`). Generated schema admits aliases.

**Registration / availability predicate.** Registered once via `calibrateToolEntry` (also spread into `machineryToolEntries` at `registry/machinery.ts:73,841`); `TOOL_REGISTRY` uniqueness guard (`registry.ts:432-441`); phase-filtered only.

**Handler.** `calibrateToolEntry.invoke` finds the machine, validates kind, optionally updates a named worker's pay/fatigue through `updateWorkerDay`, then stamps `calibrationDays[kind] = dayOrdinal(yearIndex, day)` on that machine (`machinery-logistics.ts:50-169`). With no `kind`, it only applies +1 condition (legacy path, :64-75).

**Engine mutation.** Stamped `calibrationDays` is machine state; overdue debits are computed in `applyCalibrationConsequences` for active orders whose `lastProgressTick === clock.ticks` and `machine.calibrationDays !== undefined` (`machinery-system.ts:628-649`). `extraL = lastProgressHours × areaRateAcH × rateLPerAcre × (overapply + overlap)`; waste posted to `crop_protection`/`cash`; notice added once by id.

**Scheduler/Night caller.** `createMachinerySystem.run` calls `applyCalibrationConsequences` every tick at `machinery-system.ts:297`; `runScheduledMaintenance` at :302; the interval itself is read in `calibration.ts#calibrationOverdue`.

**Persisted state + invariants.** `MachineState.calibrationDays` (optional, per kind) is persisted; `invariants-foundation.ts:302-305` validates optional lead/available dates; calibration bounds are not separately invariant-checked, so a stale/forged stamp is bounded only by tool validation.

**Observation/alert.** Notice `SPRAYER_UNCALIBRATED` with message disclosing 15%/7.5% (`machinery-system.ts:684-688`); `get_machinery_status` exposes `calibrationDays` (`registry/machinery.ts:288`); notice is not mapped to an enabling tool (SPS-60-11).

**Ledger/NAV settlement.** Waste cash posting is `crop_protection` debit / `cash` credit (`machinery-system.ts:660-677`); calibration labour accrues to worker pay when a named worker is used (`machinery-logistics.ts:128-133`); no double-post guard beyond `addNoticeOnce` and applyEffects ledger balance.

**Exact source symbols.** `engine/calibration.ts#CALIBRATION_INTERVAL_DAYS:56`, `#calibrationOverdue:202`, `#sprayerOverapplyPct:238`, `#overlapWastePct:243`; `engine/machinery-system.ts#applyCalibrationConsequences:620`; `tools/registry/machinery-logistics.ts#calibrateToolEntry:41`; `engine/agronomy-spray-efficacy.ts#sprayEfficacyForField:5`; `engine/agronomy.ts#fieldPestQuality:424`.

## Findings raised here
- **SPS-60-01 (Critical)** — calibration consequences bound to wrong machine.
- **SPS-60-04 (High)** — over-application does not reach crop outcome.
- **SPS-60-11 (Low)**, **SPS-60-12 (Low)**.
