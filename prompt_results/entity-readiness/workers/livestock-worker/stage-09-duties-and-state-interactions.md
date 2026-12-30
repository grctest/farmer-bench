# Stage 09 — Livestock-worker duties and interactions with herds, crops, machines, stakeholders

Prompt section 3.9: do the specific chores reach real herd state (feed/water/bedding/clean
health and welfare; vaccinate/deworm/foot_trim/shear health programme; inspect/dispose/vet
diagnostics and biosecurity; `night_check`/`lambing_watch` at night), and does
`buildObservation` report duty status, standing duties, bedding age, night-work exposure and
the next enabling tool before a welfare issue becomes a loss?

## Evidence matrix

| Chore | Handler → engine mutation | Symbol | Evidence |
|---|---|---|---|
| feed | `recordCareTask` stamps `lastFed`, +0.5 health; `creditCareReserves` draws a kg ration lot from inventory, credits `feedReserveKg` and posts `feed`/`inventory` ledger | `care.ts#recordCareTask`, `#creditCareReserves` | source-verified |
| water | requires the `water_system` structure; stamps `lastWaterCheck`, +0.5 health, credits one day of `waterReserveL` | `workforce.ts#guardedDutyCareTask`, `care.ts#creditCareReserves` | source-verified |
| bedding / clean / pen_cleaning | stamps `lastBedding` (7-day window); +0.5 health; stale bedding charges 0.25/day and raises dairy mastitis incidence | `care.ts#recordCareTask`, `#beddingStalenessPenaltyPerDay`, `dairy-operations.ts#mastitisRiskFromBedding`, `livestock-tick.ts` | source-verified |
| vaccinate | `recordCareTask` records `vaccinate`, health +1, `lastVet`; in `husbandry_task` also calls `vaccinateHerd(pathogen)`; in herd-health-programme a `CERT_REQUIRED` gate | `tools/registry/animal-care.ts` (~626), `livestock-disease.ts#vaccinateHerd`, `herd-health-programme.ts` | source-verified |
| deworm / foot_trim / shear / inspect / vet | `recordCareTask` stamps the appropriate care clock (+health delta per `CARE_TASK_SPECS`); `inspect`/`deworm`/`vet` also call `recordStateDiagnostics` | `care.ts#recordCareTask` | source-verified |
| dispose | removes dead stock / shares, pays disposal, writes the disposal duty; `husbandry_task` records disposal ordinals | `tools/registry/animal-care.ts` (~683), `care.ts` | source-verified |
| night_check / lambing_watch | scheduled chore via `assign_task`; `nightPremiumMultiplier 1.25`; `nightWorkExposure` + `nightWorkRecoveryDays`; critical and specialty-gated (`stockperson`) | `task-assignments.ts#TASK_KIND_SPECS`, `tools/registry/labor.ts` (~1414) | source-verified |
| Diagnostics | `recordStateDiagnostics` writes `herd.diagnostics` (on inspect/deworm/vet); published via `latestHerdDiagnostics` into `HerdCareObservation.diagnostics` | `care.ts#recordCareTask`, `observe-views.ts` (herdCare map) | source-verified |
| Observation — crew | `buildObservation().readiness.crew` publishes `role`, `specialty`, `dutyStatus` (`present/late/no_show/none`), `standingDuties` (with `dueDay` + `enablingTool`), `dutyCount`, `overdueDutyIds`, `nightExposureCount`, `nightWorkExposure`, `hourlyWageCents`, `noShowProb`, `parlorQualified`, `stockChoresQualified` | `observe.ts#CrewReadinessObservation`, `observe-views.ts` (~7250) | source-verified |
| Observation — herd care | `buildObservation().readiness.herdCare` publishes `due` reasons, `neglected`, `healthPenaltyPerDay`, `beddingAgeDays`, `overdueDays`, `daysUntilDue`, `enablingTool` | `observe.ts#HerdCareObservation`, `observe-views.ts` (~7257) | source-verified |
| Observation — alerts | `standingDutyAlerts` emits `rosters:<id>` "Standing <task> duty overdue" with `enablingTool: manage_workforce`; `herdCare` rows carry `enablingTool` (`husbandry_task`) | `workforce.ts#standingDutyAlerts`, `observe-views.ts` | source-verified |

## Notes

- A `herdId`-less standing duty still records its completion and hours but applies no herd care
  effect (by design — `advanceStandingDuties` guards the care task on `duty.herdId !==
  undefined`).
- The `night_check`/`lambing_watch` chores are `assign_task` kinds, not standing duties: they
  do not appear in the `standingDuty` roster and are not visible in `herdCare.due`.
- `guardedDutyCareTask`'s feed prerequisite only requires *some* kg ration lot with quantity
  > 0, whereas `creditCareReserves` requires the lot to cover a full day's kg need. A lot with
  a partial quantity therefore passes the gate but silently credits nothing while still
  stamping `lastFed` and applying +0.5 health (LW-06).

## Stage verdict

**Functional with caveats** (source-verified). The chore→herd→observation chain is live; the
feed prerequisite/credit mismatch (LW-06) can mask a starving herd.
