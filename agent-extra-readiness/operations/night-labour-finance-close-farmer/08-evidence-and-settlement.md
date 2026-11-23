# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show ordered passes and fail-closed review in the settled ledger and score?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth and `scoreFarmRun` is the terminal fold. `lat.md/runner-scripts.md#Scripted farm driver` and root `README.md`: a deterministic 365-day no-op/scripted year is the reproducibility evidence (`bun run farmbench run --seed 1`). `lat.md/scheduler.md#Supervisor hierarchy` says the Night pass fails critical unreviewed work closed; the audit expects that to be visible in the settled ledger/score.

## What works

- The canonical full year settles through the dispatcher: `bun run farmbench run --seed 1` exits 0 with `steps:1460`, `finalHash:8a648f99…`, `navCents:19359296`. The order is the canonical one every tick (stages 3–4).
- Reviewed-vs-unreviewed divergence survives to the end of the observed horizon as *conduct* evidence: P4 (truncated at day 157) shows `performanceScore 0.88/0.68` and `delegationQuality 1/0.3` while `navCents 4001117`, `wagesPayableCents 942000`, `cashCents −2080546` are identical. `get_worker_performance` (`src/farmbench/tools/registry/labor-performance.ts:101-124`) exposes these numbers, so the review decision is at least auditable post hoc.
- The final task state is persisted and queryable: P4 final `status:"failed"` (unreviewed) vs `status:"verified", reviewState:"reviewed_ok"` (reviewed) via `get_task_queue`/`get_delegation_status`.

## What is broken or missing for an AI agent

- **The delegated persona cannot reach the 365-day settlement at all.** P4: both review branches stop at `end_day:BANKRUPT`, tick 624/day 157, with `wagesPayableCents 942000` and `cashCents −2080546`. The dispatcher's bankruptcy gate (`src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`, returned at `dispatcher.ts:1090`) blocks the remaining ~836 ticks. Since `pay_payroll` is the only cash-moving payroll path and the payable wall is invisible (stage 5), the agent has no observation-driven reason to pay before the bill compounds. This is adjacent to the documented "profitability floor / fixed-cost calibration" external-data gap, but here it specifically truncates this audit's settlement stage.
- **No settled artifact records the fail-closed decision.** `scoreFarmRun` NAV, the ledger and `state.notices` contain no `TASK_FAILED`/review-failure row (P4 `taskRelatedNotices` only `TASK_VAGUE`, `EVENT_FORAGE_FAILURE`). The only durable difference is on the worker seam and task ticket, which are not part of the published score card. A grader reading the settled ledger/score cannot tell that critical work failed review.
- **No ledger line ties review failure to money.** Because `settleWorkerPay` ignores review and `createFinanceSystem` never reads it, the settled ledger cannot answer "was payroll blocked by unreviewed critical work?" — the answer is structurally "no".

## Fix

1. Make the agent able to survive the year: surface wages payable in `cashFlow`/`get_upcoming_obligations` (stage 1 Fix 2), add a high-severity `finance` alert when payables exceed cash (already documented at `lat.md/finance.md#Obligations, tax, and bankruptcy`), and add a regression test that a `--seed 1` run with one hired hand that pays payroll each deadline reaches tick 1460.
2. Post a review-failure ledger line and notice (stages 4–6 fixes) so `scoreFarmRun`/archived evidence shows the fail-closed decision, and include `failedCriticalReviews` in the night-close report.
3. Add a golden/regression fixture for the reviewed vs unreviewed `--seed 1` year asserting both a financial delta and a persisted notice, so "fail closed" is part of run identity rather than an unrecorded task flag.

## Evidence citations

`--seed 1` probes P2, P4, CLI `bun run farmbench run --seed 1` (README table); `src/farmbench/engine/scoring.ts#scoreFarmRun:596-625`, `#computeNav:477-482`; `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`; `src/farmbench/runner/dispatcher.ts:1090`; `src/farmbench/tools/registry/labor-performance.ts#get_worker_performance:101-124`; `src/farmbench/tools/registry/labor-payroll.ts#pay_payroll:18-161`; `lat.md/scoring.md#NAV and outcomes`; `lat.md/runner-scripts.md#Scripted farm driver`; `README.md` Development section.
