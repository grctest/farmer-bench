# The night-labour-finance-close farmer

Audit lens: Night labour, delegation and finance passes run in the fixed order and fail closed on unreviewed critical work. Narrow systems slice.

## Overall verdict

**Partially functional.**

The core fail-closed mechanism is real. At Night the labour system calls `advanceDelegationNight`, which fails overdue critical tasks that have no review and records an `unreviewed_critical` verification outcome (`src/farmbench/engine/delegation.ts:420-503`). Payroll then withholds the corresponding wages through `failedReviewWithholdingCents` and `settleWorkerPay`, emitting a `CRITICAL_TASK_REVIEW_FAILED` notice with the `verify_task` enabling tool (`src/farmbench/engine/labor-system.ts:623-638`, `927-951`; `src/farmbench/engine/labor.ts:351-393`, `431-449`). The finance composer runs after the labour system in the standard set (`src/farmbench/engine/systems.ts:200-229`), so its payroll-penalty and lending passes see the settled labour state. The unreviewed backlog is also surfaced as a medium alert before Night (`src/farmbench/engine/observe-views.ts:3342-3353`).

Gaps:

- The withholding authority is built only from tasks that failed **this** Night. On the next Night the same still-unreviewed failed task no longer withholds new wages.
- The performance pass runs after payroll, so tonight's score update is not reflected in tonight's pay.
- The owner-only Night branch skips `advanceDelegationNight`.
- The Night-pass order has no runtime assertion; it is an array literal.

## Technical result

- Exposed: mostly - review state, payroll inputs and obligations are visible; the pass order itself is not.
- Reachable: yes - all four passes are in the live tick pipeline.
- Executed: yes for delegation, payroll and finance; performance executes later in the same Night.
- Effective: yes for the failure night; not durable across nights (F16-1).
- Observable/recoverable: yes - alerts, notices and `verify_task`.
- Settled/durable: yes - ledger postings, wages payable and task state persist.
- Repeatable/economical: not re-probed at runtime.

## Economic result

**Not re-probed.** No seed-42 365-day run was executed (runtime not re-probed). Withholding and penalties are priced in source, but the realized cash effect is not measured. The published scripted-year baseline is unprofitable on seeds 1-3 (`README.md:3`).

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Delegation night | [stage-2-delegation-night.md](stage-2-delegation-night.md) | Functional |
| 3 Performance night | [stage-3-performance-night.md](stage-3-performance-night.md) | Partially functional |
| 4 Finance close | [stage-4-finance-close.md](stage-4-finance-close.md) | Functional |
| 5 Payroll | [stage-5-payroll.md](stage-5-payroll.md) | Partially functional |
| 6 Fail-closed probe | [stage-6-fail-closed-probe.md](stage-6-fail-closed-probe.md) | Partially functional |
| 7 Reorder probe | [stage-7-reorder-probe.md](stage-7-reorder-probe.md) | Partially functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

## Other documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).

Re-verification against current source confirmed F16-1 through F16-5 and added one new Low finding (NEW-01). Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.
