# Stage 3 — Performance night

## Question

Does `advanceWorkerPerformanceNight` run in its fixed position after delegation and before finance close?

## Intended contract (docs)

`lat.md/machinery-labor.md#Worker performance and coaching` describes `advanceWorkerPerformanceNight` scoring each verified/done/failed/refused task once, using persisted `workQuality` and `reviewState`, storing the result on the worker seam; it also says `delegationQuality` stays separate from reliability and performance. `lat.md/finance-night.md#Lifecycle and household` lists the fixed Night-subsystem order, and `lat.md/design-decisions.md#Hash order` says subsystem order is hash order.

## What works

- The order is literal and verified: `src/farmbench/engine/labor-system.ts#runNightDomainPasses:537-559` runs `advanceOwnerIllnessNight` (542) → **`advanceDelegationNight` (543)** → `rollWorkerReliabilityNight` (544) → **`advanceWorkerPerformanceNight` (545)** → incident/reproduction/… → `advanceLabourComplianceNight` (557). So performance scoring observes the delegation result, which is the documented dependency (`taskReviewScore` reads the same state).
- `advanceWorkerPerformanceNight:228-289` is a real state mutation: P2 shows a worker seam appearing with `performanceScore 0.68` (unreviewed critical task, quality 0) versus `0.88` (reviewed_ok, quality 1) after the same two Nights. It scores each task at most once via `lastScoredTaskId` (`worker-performance.ts:246-251`).
- `delegationQuality:57-73` and `performanceScore:48-50` remain separate metrics (P2: 0.3 vs 0.68 unreviewed; 1 vs 0.88 reviewed), matching the doc's "not collapsed into one field".
- The labour system itself sits before finance in the tick: `CANONICAL_SYSTEM_ORDER:18-35` (labor 9, finance 13) and `createStandardSystems:176-198` push `createLaborSystem()` before `createFinanceSystem()`.

## What is broken or missing for an AI agent

- **The performance signal cannot change money or score decisions.** P2: the whole difference between the reviewed and unreviewed branch is `performanceScore` (0.88 vs 0.68) and `delegationQuality` (1 vs 0.3); `wagesPayableCents`, `cashCents` and `navCents` are byte-identical. `settleWorkerPay` (stage 5) never reads the seam, and `scoreFarmRun` NAV does not include it. A metric that cannot change a decision is advisory-only under the prompt's standard.
- **No sub-pass order is observable.** There is no tool exposing that delegation precedes performance; P1/P7 show no pass-order field. An agent cannot verify its dependency or explain a performance change from the public surface.
- **`coachWorker`/`warnWorker` are gated by an opposite sign to the visible score.** `coachWorker:128-156` requires `tasksCompleted >= 1`; `warnWorker:159-184` has no such requirement. Since `tasksCompleted` is only advanced by `advanceWorkerPerformanceNight`, a freshly hired hand can be warned but not coached — minor, but relevant to an agent managing a crew.

## Fix

1. Route the scored seam into a financial decision: e.g. have the Night payroll pass withhold/escrow a bounded share for `failed` critical tasks, or make `pay_payroll` require `performanceScore >= threshold` for tasks of that worker — then add a regression test that `navCents`/wages differ by review state.
2. Expose the intra-labour sub-pass order via the `get_night_pass_order` tool from stage 1 Fix 1.
3. Align `warnWorker` with `coachWorker` by requiring at least one finished task before allowing a warning, or document the asymmetry in `lat.md/machinery-labor.md#Worker performance and coaching`.

## Evidence citations

`--seed 1` probes P1, P2, P3 (README table); `src/farmbench/engine/labor-system.ts#runNightDomainPasses:537-559`; `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight:228-289`, `#delegationQuality:57-73`, `#performanceScore:48-50`, `#coachWorker:128-156`, `#warnWorker:159-184`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35`; `src/farmbench/engine/systems.ts#createStandardSystems:145-200`.
