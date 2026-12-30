# Stage 3 — Crew configuration

Scope: `manage_workforce` (`roster` / `spend_limit` / `specialty` / `certify` / `gaps` / `run_round` / `hire` /
`status` / `spray_duty`), `train_worker`, `set_autonomy_policy`, `coach_worker`, `warn_worker`,
`get_worker_performance`, `buy_ppe`; skill floors, seeded exams, spend authority, standing-duty execution,
safety coverage and observable roster gaps.

Evidence class for the whole stage: **source-verified**.

## Evidence matrix

| Gate | Tool / action | Schema (provider, generated) | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Symbol |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_workforce` | generated: `action`, `assignees`, `cert`, `certification`, `chore`, `duty`, `duty_id`, `field_id`, `herd_id`, `intervalDays`, `limit_cents`, `specialty`, `task`, `worker_id`, … (`additionalProperties: false`) | `order 98.1`, `phase M/A/E`, always available | switch on `action` | see rows below | `advanceStandingDuties` on the Night labour pass | `extendedSystems.standingDuties`, `extendedSystems.sprayStandingDuties`, `workerSeams` | `{ duties, completions, overdue }` for `gaps`; `standingDutyAlerts` | none | `src/farmbench/tools/registry/workforce.ts:37` |
| ↳ `specialty` | `setWorkerSpecialty` | — | `specialty` arg | `workforce.ts:1139` | `workerSeams[].specialty` | — | `assertStandingDutiesState` (specialty must be a `WORKER_SPECIALTIES` key) | — | none | `src/farmbench/engine/workforce.ts:1139` |
| ↳ `spend_limit` | `setSpendLimit` | — | `worker_id`, `limit_cents` | `workforce.ts:1029` | `workerSeams[].spendLimitCents` | read by `withinSpendAuthority` in `delegateWorkOrder` | invariant: `spendLimitCents >= 0`; `MAX_SPEND_AUTHORITY_CENTS = 10_000_000` → `AUTHORITY_EXCEEDED` | `CrewReadinessObservation.spendLimitCents` | none | `src/farmbench/engine/workforce.ts:1029`, `:1125` |
| ↳ `certify` | `attemptCertification` | — | `worker_id`, `certification` | `workforce.ts:1180` | charges 6,000c, rolls `bern.labour.cert`; pass → `skill + 0.1` and appends certification; fail → `nextAttemptDay` cooldown 7d | — | `workerSeams[].certAttempts`, `nextAttemptDay`, `nextAttemptYearIndex`; cap 12 | `CERT_EXAM_FAILED` / `OK`; `crewReadiness.certAttempts`, `nextAttemptDay` | `postLedgerEntry` debit `professional_fees` / credit `cash` 6,000 | `src/farmbench/engine/workforce.ts:1180` |
| ↳ `roster` / `spray_duty` | `setStandingDuty` / `setSprayStandingDuty` | — | `task` (`isCareTask`), `assignees`, `intervalDays`, `herd_id`, `field_id` | `workforce.ts:412`, `:491` | appends duty with `lastDoneDay = clock.day` | `advanceStandingDuties` materialises due duties with seeded attendance | `assertStandingDutiesState`: max 16 duties / 64 completions, interval 1..30, unique ids, `lastDoneDay` 1..365 | `standingDutyAlerts`; crew `dutyCount`, `overdueDutyIds`, `standingDuties`, `dutyStatus` | none directly (completed duty hours become payable via `dutyHoursForWorkerOnDay`) | `src/farmbench/engine/workforce.ts:412`, `:491`, `:820` |
| ↳ `run_round` | `runDutyRound` | — | `duty_id`, `worker_id` | `workforce.ts:645` | records a completion with seeded attendance | — | `standingDuties.completions` | completion record | hours accrue pay at Night | `src/farmbench/engine/workforce.ts:645` |
| ↳ `gaps` | reads roster | — | — | `workforce.ts:220`, `:1003` | none | — | reads | `{ duties, completions, overdue }` | — | `src/farmbench/engine/workforce.ts:220` |
| ↳ `hire` | reuses `hire_worker` | — | — | `registry/workforce.ts:56` | delegates to `laborToolEntries.hire_worker`, then optionally `setWorkerSpecialty`; on specialty failure returns the **pre-hire** state | — | as stage 1 | — | as stage 1 | `registry/workforce.ts:56` |
| Exposed | `set_autonomy_policy` | generated: `worker_id`, `reviewThreshold`, `autoVerify` | `order 49.51` (`labor-performance.ts:70`), `M/A/E` | `setAutonomyPolicy` | writes `workerSeams[].reviewThreshold`/`autoVerify` | `advanceDelegationNight` → `nightAutoVerify` | requires employed **foreman** user and `workerAvailable(foreman)` → `MANAGER_EXHAUSTED`; threshold in `[0,1]` | `delegationPolicies` observation (policy + Night projection) | none | `src/farmbench/engine/worker-performance.ts#setAutonomyPolicy` |
| Exposed | `coach_worker` / `warn_worker` | generated (`worker_id`) | `labor-performance.ts:24`, `:52`, `M/A/E` | `coachWorker` / `warnWorker` | EWMA step ±0.05 (±0.10 for a warning), caps 4 / 6 | `advanceWorkerPerformanceNight` folds task outcomes | `performanceScore` bounded `[0,1]` | `get_worker_performance` | none | `src/farmbench/engine/worker-performance.ts` |
| Exposed | `get_worker_performance` | generated: `worker_id`, `cursor`, `days`, … | `labor-performance.ts:112`, `phase '*'`, `readOnly` | report + `delegationQuality(state)` | none | — | reads | performance tier, morale band, resignation risk, reliability, reviewThreshold, autoVerify, failedReviewTaskIds | none | `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` |
| Exposed | `buy_ppe` | generated: `ppe_id`, `quantity`, `ppe` … | `registry/compliance.ts:972`, `M/A/E` | `buyPPE` | appends/merges `labourCompliance.ppe` line | `ppeHazardFactor` is read by `safetyIncidentRate` and `safety-system.ts` Night injury roll | max 12 PPE lines → `RECORD_CAP_EXCEEDED`; cost `costCents * quantity` | `ppeStatus` (eligible, factor, per-line allocated); `crewReadiness[].ppeEligible/ppeStocked/ppeFactor` | debit `equipment` / credit `cash` | `src/farmbench/engine/labour-compliance.ts#buyPPE` |
| Exposed | `train_worker` | generated | `laborTrainingToolEntries` (order 95) | `trainWorker` | +0.1 skill (cap 2), 12,500c | — | `WorkerState.skill` | — | ledger `professional_fees`/`cash` | `src/farmbench/engine/labour-management.ts#trainWorker` |

## Trace — does configuration change behaviour?

- **Skill floors gate binding, not labels.** `operatorQualifiedForOperation`
  (`scheduler/index.ts:275`) requires the mapped `SPECIALTY_FOR_OPERATION` specialty and the
  `WORKER_SPECIALTIES[required].minSkill` before a hand can bind an order; `assign_task` →
  `planChore` applies `SKILL_REQUIRED_FOR_CARE_TASK` / `GENERAL_CARE_MIN_SKILL` and
  `SPECIALTY_FOR_CARE_TASK` on the duty path.
- **Paid exams are real.** `attemptCertification` charges the fee (permanent even on a failed roll — the
  tool must be invoked alone because a failed exam commits its fee, `machinery-labor.md`), rolls a seeded
  `labour.cert` draw, raises skill on pass and appends the certification to `WorkerState.certifications`
  (the same list `operatorQualifiedForOperation` and the spray gate read).
- **Spend authority.** `withinSpendAuthority` is consulted in `delegateWorkOrder` for both the manager and
  the worker: `delegatedJobCostCents(acres)` = `max(5,000, acres * 1,800)`; over → `APPROVAL_REQUIRED`.
  `MAX_SPEND_AUTHORITY_CENTS = 10_000_000` bounds the cap itself.
- **Standing duties execute.** `advanceDelegationNight` calls `advanceStandingDuties(state, seed)`
  (`delegation.ts:606`); due duties are materialised with seeded attendance, recorded in
  `standingDuties.completions`, and `dutyHoursForWorkerOnDay` converts same-day completions into payable
  hours in `createLaborSystem` (`labor-system.ts:700`). `dutyHoursReservedForState` holds the roster's
  capacity claim out of the scheduler budget via `overheadReserveHoursForState`.
- **Authority**. `setAutonomyPolicy` is a foreman-only write (non-foreman → `FOREMAN_NOT_AUTHORISED`) and
  refuses an unavailable foreman (`MANAGER_EXHAUSTED`), matching `verify_task`'s rule. The policy is
  consumed by `nightAutoVerify` (`delegation.ts:496`) and by `verifyTask`.
- **PPE**. `ppeHazardFactor` = `1 - coverage * (1 - bestFactor)` where coverage is `allocated/heads`
  (one respirator cannot protect a whole crew). It is read by `safetyIncidentRate` on the Night injury roll
  (`safety-system.ts`) and by the spray/flow cut gates (`sprayPPEStocked`, `flowerCutPPEStocked`).
- **Coverage observation**. `workerPerformanceReport` returns `performanceScore`, tier, morale band,
  resignation risk, `tasksCompleted`, `coachingCount`, `warningCount`, `reworkCount`, `incidentCount`,
  `reliabilityScore`; `CrewReadinessObservation` adds `specialty`, `stockChoresQualified`, `dutyCount`,
  `overdueDutyIds`, `certAttempts`, `nextAttemptDay`.

## Stage verdict

**Partially functional (source-verified).** Every configuration primitive is exposed and has a live
consumer. Defect: CRE6-05 — `set_worker_schedule` (`registry/labor.ts:971`) defaults `timeOffDays` to `0`,
so a scheduling call silently cancels an active `rest_worker` booking.

Confirmed-resolved notes from the prompt's "current implementation notes": `MAX_SPEND_AUTHORITY_CENTS` exists
(`workforce.ts:71`) and `spanLimit`/`foremanAllowlist` are published (stage 2/7).
