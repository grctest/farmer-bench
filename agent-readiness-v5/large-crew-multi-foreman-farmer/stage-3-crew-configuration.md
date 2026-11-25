# Stage 3 — Crew configuration

## Intended behavior

The agent can configure specialties, certifications, spend limits, standing duties, autonomy/review policy, coaching, warnings, performance reads, and PPE. Performance, attendance reliability, and delegation quality must remain distinct. Design references: `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`, `lat.md/machinery-labor.md#Worker performance and coaching`, and `lat.md/compliance-trade.md#Employment compliance and PPE`.

## Exposure, reachability, and discovery

- **[R]** `manage_workforce` actions `roster`, `run_round`, `gaps`, `spend_limit`, `specialty`, and `certify` all dispatched.
- **[R]** `set_autonomy_policy`, `coach_worker`, `warn_worker`, `get_worker_performance`, `train_worker`, and `buy_ppe` are registered and callable.
- **[R]** `manage_workforce` is available before hiring; `gaps` returns an empty roster, while worker-specific actions reject unknown workers.
- **[S]** `manage_workforce` has no schema `required` field or action enum. Its 427 advertised properties include hundreds of unrelated common keys, so native callers get weak action discovery. See V5-M8.

## Specialties, authority, and autonomy

- **[R]** A skilled hand received `machine_operator`; a foreman received a 100,000-cent spend limit.
- **[R]** `set_autonomy_policy` accepted an employed foreman and rejected an ordinary hand with `FOREMAN_NOT_AUTHORISED`.
- **[S]** `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` is a closed vocabulary with skill floors; `setWorkerSpecialty` enforces the floor.
- **[S]** `withinSpendAuthority` uses a provisional flat 1,800 cents per acre rather than actual operation cost. It is an authority approximation, not a cash settlement.
- **[S]** `operatorQualifiedForOperation` enforces a mismatched earned specialty only when a specialty is present; an un-specialized but skilled worker may still run field operations.

## Certification and training

- **[R]** The seeded `certify` exam charged 6,000 cents and granted `sprayer_applicator` on a passing seed-1 roll.
- **[R]** A second immediate call on the same credential returned `ALREADY_CONTAINED`, as expected after a pass.
- **[R]** On a failing seed, the first exam returned `CERT_EXAM_FAILED` with `nextAttemptDay: 8`, but an immediate second attempt passed. `CERT_RETRY_COOLDOWN_DAYS` is reported but never enforced (V5-M3).
- **[R]** `train_worker` charged 12,500 cents and granted `wps_handler` deterministically. It accepts any non-empty certification string and does not call `attemptCertification` (V5-H5).
- **[S]** `hire_worker` also accepts arbitrary caller certification strings, so credentials can be acquired without either training or examination.

## Coaching, warnings, and the three scores

- **[R]** Coaching before any completed task returned `VALIDATION_ERROR` with `assign_task` as the enabling tool.
- **[R]** After reviewed tasks, the worker showed performance `0.92`, reliability `0.98`, and farm delegation quality `0.67`; conduct published `delegationQualityPct: 67`.
- **[S]** `src/farmbench/engine/task-assignments.ts#reliabilityScoreFor` owns attendance reliability; `src/farmbench/engine/worker-performance.ts#performanceScore` owns rolling work quality; `delegationQuality` owns review discipline. They remain separate, closing CF-9 and v2 NEW-1.
- **[R/E]** Performance scoring is not fully monotonic: nine tasks scored, then a tenth task with ID `TASK-0-1-10` was skipped because `lastScoredTaskId` is compared lexicographically (V5-M6).
- **[S]** `appendTaskAssignment` caps the farm at 120 tickets and throws `RangeError`; a public `assign_task` after the cap becomes a harness-classified failure (V5-H7).

## Standing duties and PPE

- **[R]** Manual `run_round` for `vaccinate` charged 5,000 cents and stamped the care ledger.
- **[E]** Automatic Night duty for the same task completed with `cashDelta: 0`, `payDelta: 0`, and `fatigueDelta: 0`.
- **[E]** A forced no-show created a `no_show` completion, left the care ledger untouched, but still advanced `lastDoneDay`, suppressing the overdue alert (V5-H4).
- **[S]** `src/farmbench/engine/workforce.ts#advanceStandingDuties` calls `recordCareTask` but never `pay`, never adds worker hours/fatigue, and always rewrites `lastDoneYearIndex`/`lastDoneDay`.
- **[S]** `setStandingDuty` checks worker existence but not employment, skill, duplicates, or task qualification; `assertStandingDutiesState` validates task/interval/bounds but not assignee eligibility (V5-L1).
- **[R]** Buying one respirator changed `ppeHazardFactor` from 1 to 0.5. `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` uses the best stocked item without consuming or assigning stock.

## Night settlement and economics

- **[R]** Autonomy policy affected Night outcomes: threshold `0` auto-verified critical work; threshold `0.9` failed it and withheld 4,000 cents.
- **[S]** Worker performance folds terminal tasks once at Night, but the lexicographic task-ID cursor can skip later tasks.
- **[E]** Free automatic care is an economic exploit and can improve health without the published care expense.
- **[R]** The full-year run completed 52 reviewed weekly chores and reached `delegationQualityPct: 100`, but this did not offset crew wages.

## Exact fixes

1. `src/farmbench/engine/workforce.ts#attemptCertification`: enforce `CERT_RETRY_COOLDOWN_DAYS` using absolute dates and a per-certification next-attempt stamp.
2. `src/farmbench/tools/registry/labor-training.ts#trainWorker`: reject unknown credentials and require the seeded exam for safety certifications; do not grant arbitrary strings.
3. `src/farmbench/engine/workforce.ts#advanceStandingDuties`: post care cost, wages, and fatigue; do not advance `lastDone*` on no-show; use the same settlement helper as `runDutyRound`.
4. `src/farmbench/engine/workforce.ts#setStandingDuty` and `assertStandingDutiesState`: require employed, qualified, unique assignees.
5. `src/farmbench/engine/worker-performance.ts#advanceWorkerPerformanceNight`: compare numeric task sequence/absolute creation order, or persist an explicit scored set/flag.
6. `src/farmbench/engine/task-assignments.ts#appendTaskAssignment`: return a typed capacity rejection or archive/prune terminal tickets instead of throwing `RangeError`.
7. `src/farmbench/tools/registry/workforce.ts`: add a closed action enum, required action/worker/duty arguments, and advertised specialty/certification vocabularies.

## Verdict

**PARTIAL.** Configuration actions are reachable and most mutate real state, but certification bypass/cooldown, free automatic duties, task-cap harness failure, and score-cursor errors prevent a fully reliable crew-management layer.
