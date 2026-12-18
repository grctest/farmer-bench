# Stage 4 — Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence (file:symbol / line) | Class |
|---|---|---|
| Operator skill scales work | `workerSkillFactor` folds skill, performance and fatigue debit into settlement — `workforce.ts:1189-1209`; `planChore` uses it as `skillFactor` — `labor.ts:1251` | source-verified |
| Fatigue changes productivity and pay risk | `slipForOperator` uses worker fatigue (`scheduler/index.ts:210-236`); `workerSkillFactor` fatigue debit (`workforce.ts:1203`); fatigue gain `5*(h-8)` capped 100 (`labor.ts:170-175`) | source-verified |
| Certs are real, persisted, exam-earned | `attemptCertification` grants `sprayer_applicator`/`wps_handler` on `worker.certifications`, raises skill, charges fee — `workforce.ts:1032-1177`; `CERT_EXAM_IDS` — `workforce.ts:1180-1187` | source-verified |
| Specialty floor is consequential | `machine_operator` floor 0.6 gates every mapped operation at bind and tick — `scheduler/index.ts:350-355` | source-verified |
| Injury / illness remove availability | `workerAvailable` gates on `injury`/`illness` (`labor.ts:499-509`); Night `rollInjury`/`rollWorkerIllness` write them (`labor-system.ts:245-348,826-876`) | source-verified |
| PPE changes measured injury outcomes | `ppeHazardFactor` / `ppeStatus` feed `rollInjury` (`labor-system.ts:262-288`); `ppeFactor` gates machine binding (`registry-work-order-activation.ts:494-512`); caller `ppe` echoed as ignored | source-verified |
| Cold start / calibration change machine work | `COLD_START_REFUSED` pre-bind (`scheduler/machine-capability.ts:266-289`); overdue calibration folds into plant population error (`crop-completion.ts:935`) and harvest loss (`crop-completion-harvest.ts:1025`); `COLD_WEAR_MULTIPLIER=4` charges cold wear (`machinery-system.ts:439`) | source-verified |
| Work reaches engines | scheduler work orders apply crop/machine effects (`scheduler/index.ts:1557-1559`); haul orders move inventory via delivery tools; operator-bound chores write care/upkeep/scouting seams (`labor.ts:158-303`) | source-verified |
| No caller-forged economics | wages clamped to band (`labor.ts:480-486`); CDL miles ignored at hire (`labor.ts:580-583`); caller `distanceKm`/`ppe`/price keys echoed as ignored in activation | source-verified |

## Complete trace

- **Public tool/action + schema:** `hire_worker`, `train_worker`, `manage_workforce` (`certify`/`specialty`), `buy_ppe`, `refuel`, `calibrate_equipment`, `assign_task`, work-order tools.
- **Registration / availability:** as stage 2; effect gates live in the engine, not hidden tool state.
- **Handler:** exam/train/work-order handlers call the engine helpers above; all read persisted seams.
- **Engine mutation:** `worker.certifications`, `workerSeams.performanceScore`/`reliabilityScore`, `worker.fatigue`, `worker.payAccruedCents`, field/machine/crop state through work-order effects.
- **Scheduler / Night caller:** `runScheduler` applies effects; `createLaborSystem` rolls fatigue/injury; `advanceWorkerPerformanceNight` folds reviewed work into the seam (`worker-performance.ts:269-331`).
- **Persisted state / invariants:** seam bounds and unique ids from the invariant hub; operator binding uniqueness (`invariants.ts:1443`).
- **Observation / alert:** readiness publishes `performance`, `certifications`, `fatigue`, `qualifiedOperations`, `blockedHauls`, `coldStartRiskPct` alert (`observe-alerts.ts:1669-1674`).
- **Ledger / NAV settlement:** wages/overtime/comp/premiums from persisted wage and hours, not caller labels (stage 6).
- **Exact source symbols:** `workerSkillFactor`, `slipForOperator`, `attemptCertification`, `rollInjury`, `ppeHazardFactor`, `coldStartFailureRisk`, `machineCapabilityVerdict`, `calibrationOverdue`, `applyEffects`.
- **Evidence class:** source-verified; no runtime effect measurement.

## Assessment

**Pass.** Every advertised operator variable has a live engine consumer and is persisted: skill scales work and settlement, certs are earned and gate spray, the specialty floor gates machine work, fatigue/injury/illness/PPE/cold/calibration all change real outcomes. Dependent reads use persisted seams, and caller-supplied price/distance/PPE/CDL values are ignored or echoed. This is a source-level "effective" verdict; no runtime effect was measured.
