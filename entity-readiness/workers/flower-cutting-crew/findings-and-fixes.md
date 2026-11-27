# Findings and fixes — flower cutting crew

Ranking: **Critical 2, High 5, Medium 3, Low 1** (11 findings). Every finding is **source-verified**; none is runtime-probed. "Fix" names the exact file/symbol to change; each finding carries a positive and a negative regression scenario. No source file was modified by this audit.

## Critical

### FCREW-01 — No flower-cutting specialty or hiring target
`src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES:29` publishes four closed specialties (`milker`, `stockperson`, `machine_operator`, `spray_hand`). `hireMarketCandidate:717`/`hireWorker:22` create real workers but cannot create a flower cutter. No certification path covers stem cutting.
- **Fix:** add a `flower_cutter` entry with a published `minSkill` to `WORKER_SPECIALTIES:29`; extend `workerSkillFactor:1114` to scale cut rate/grade; add a cutting certificate through `attemptCertification:957` if required; expose the value through the hiring tools and `get_hire_market`.
- **Positive scenario:** a hired cutter with the specialty appears in observation and can be bound to a flower cut.
- **Negative scenario:** an unknown or forged specialty fails validation and creates no worker or wage state.

### FCREW-02 — No per-cut hours are booked
`src/farmbench/engine/labor-system.ts#dailyLaborCycle:134` and `src/farmbench/engine/labor.ts#updateWorkerDay:112` advance real hours/fatigue/pay, but `HOURS_PER_ORDER_PHASE_TICK:295` is flat and no `stemCutRate` exists in source. A flower cut therefore consumes zero hours.
- **Fix:** derive `cutHours` from acreage and a published stem rate, bound by `OWNER_OPERATOR_BANDS:289` and the daily shift cap, and feed them into `dailyLaborCycle:134`/`updateWorkerDay:112`; reconcile against `HOURS_PER_ORDER_PHASE_TICK:295`.
- **Positive scenario:** each bloom-window cut books positive, bounded hours and one wage posting.
- **Negative scenario:** an unstaffed or over-shift cut queues without booking hours, posting cash or completing the crop.

## High

### FCREW-03 — No flower-cut qualification mapping
`src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16` has no flower operation; `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234` maps 18 operations, none to a cutter; `operatorQualifiedForOperation:270` cannot qualify a worker for a stem cut. `machine_operator` is not demonstrably sufficient because no operation maps it to flowers.
- **Fix:** add `cut_flowers` to `WORK_ORDER_OPERATIONS:16`, map it to `flower_cutter` in `SPECIALTY_FOR_OPERATION:234`, and enforce through `operatorQualifiedForOperation:270` and `workerSkillFactor:1114`.
- **Positive scenario:** a qualified, rested cutter binds to a flower work order and the cut settles.
- **Negative scenario:** a random hand is refused with `NO_QUALIFIED_CREW`; no hours, grade or cash move.

### FCREW-04 — No crewed flower cut completion
`applyCropWorkOrderCompletion:2394` and `applyFieldOperationCompletion:1203` settle known operations; no flower branch persists grade/bunch state. `checkMachineConfigure:701` and `operatorQualifiedForOperation:270` cannot jointly refuse a combine or unqualified crew for a cut that does not exist.
- **Fix:** add a `cut_flowers` effect branch in `applyCropWorkOrderCompletion:2394` that persists grade and bunch state with the bound crew and machine ids, and gate activation on both configure and qualification checks.
- **Positive scenario:** a crewed cut with a crop-scoped cutter books grade and persists crew fatigue/skill into the next cut.
- **Negative scenario:** a combine substitute or unqualified crew is refused at activation with no state change.

### FCREW-05 — PPE, heat and filings do not affect a flower cut
`PPE_PROFILES:132`, `usablePPEQuantity:162`, `ppeHazardFactor:168`, `buyPPE:441`, `heatInjuryFactor:73`, `safetyIncidentRate:7` and `LABOUR_FILING_IDS:20`/`fileLabourFiling:234`/`advanceLabourComplianceNight:342` are live but have no cut call site.
- **Fix:** bind the flower-cut work order to the PPE and heat gates, make missing PPE/dangerous heat change the realized injury/incident outcome, and require the applicable filing before a cut; expose a `buy_ppe` enabling tool on rejection.
- **Positive scenario:** buying PPE clears the gate and a cutter works a hot shift with reduced hazard.
- **Negative scenario:** an unequipped cutter in dangerous heat is blocked non-destructively with a named enabling tool.

### FCREW-06 — No-shows and reliability have no flower-cut effect
`workerAvailable:270`, `noShowProbFor:422` and `reliabilityScoreFor:409` are live but never consulted for a flower cut; a no-show cannot change whether a bloom-window cut happens.
- **Fix:** consult all three at cut activation; a no-show queues the order with `activate_work_order` and a disclosed next available hand, and updates reliability through the existing task-assignment path.
- **Positive scenario:** a reliable cutter is preferred and a no-show defers the cut without losing the stand.
- **Negative scenario:** an unreliable or unavailable cutter cannot silently complete a cut.

### FCREW-07 — Flower assignment is invisible
`buildObservation:2280` publishes worker readiness generically but no flower-cut assignment, hours, prerequisites or next enabling tool; `TASK_KIND_SPECS:55` has no flower task.
- **Fix:** add a flower-cut task kind and a cut block in `buildObservation:2280` with crew, hours, bloom window, prerequisites and `activate_work_order`/`hire_worker` hints.
- **Positive scenario:** the agent sees who is available and what tool resolves a blocked cut before committing.
- **Negative scenario:** a blocked cut is not silently invisible; the observation names the next tool.

## Medium

### FCREW-08 — No per-cut wage posting
`settleWorkerPay:169`, `ownerLaborCostCents:414` and `assertWithholdingReconciled:221` are live, but with no booked cut hours there is no single wage/owner-labour posting per cut period.
- **Fix:** stamp each cut with its booked hours and post wages/owner labour once, with overtime through `dailyLaborCycle:134`, withholding reconciled and the cost visible in `scoreFarmRun:968`.
- **Positive scenario:** a four-cut season posts four wage entries, each matching the booked hours.
- **Negative scenario:** a caller cannot supply a zero wage and a repeat call with the same cut stamp posts nothing.

### FCREW-09 — No four-window fatigue accumulation
`fatigueGainForHours:104` and Night recovery are live generically; no flower cut charges fatigue, so four bloom windows cannot accumulate durable fatigue.
- **Fix:** route each cut's hours through `fatigueGainForHours:104`, link high fatigue to `safetyIncidentRate:7`, and verify third/fourth-cut quality or safety changes persisting across ticks.
- **Positive scenario:** repeated cuts accumulate fatigue and Night recovery restores it at the published points.
- **Negative scenario:** a fatigued cutter's next cut is blocked or degraded, not silently identical to the first.

### FCREW-10 — No flower task/standing duty or delegation path
`setStandingDuty:296`, `TASK_KIND_SPECS:55` and `ORG_OWNER_ID:30` are generic; no flower-cut duty or delegated assignment exists.
- **Fix:** add a `cut_flowers` task kind and standing-duty template, and let `delegate_work_order` hand a queued flower cut to a qualified cutter under the existing authority rules.
- **Positive scenario:** a delegated flower cut is auto-dispatched to a qualified free hand and reviewed on completion.
- **Negative scenario:** an unqualified or over-authority delegation returns a specific code and no work is booked.

## Low

### FCREW-11 — Documentation drift on the hiring authority name
The prompt cites `engine/labor-management.ts#hireMarketCandidate`; the live authority is `src/farmbench/engine/labour-management.ts:717` (British spelling). The old path has no caller in source.
- **Fix:** documentation owner updates the prompt/doc citation to `engine/labour-management.ts` while keeping the drift note; this audit does not modify prompt or `lat.md/` files.
- **Positive scenario:** a reader finds the live hiring authority directly from the citation.
- **Negative scenario:** a missing module is reported as documentation drift rather than a hidden implementation.
