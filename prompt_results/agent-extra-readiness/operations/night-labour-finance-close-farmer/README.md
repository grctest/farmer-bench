# Night labour / finance close farmer - agentic readiness audit

Narrow lens: **Night labour, delegation and finance passes run in the fixed order and fail closed on unreviewed critical work** across the public tool surface and the 365-day season.

- **Verdict:** the tick order is runtime-enforced (`validateSystemOrder`), delegation closes unreviewed critical tasks as failed before payroll settles, payroll escrows their pay, performance scores them after delegation, and finance settles last. One material gap: the ranking exclusion for unreviewed delegated work is implemented in `rankability.ts` but no production caller supplies the review telemetry, so an attempt with unreviewed critical work still ranks.
- **Severity counts:** Critical 0, High 0, Medium 1, Low 3. See [findings-and-fixes.md](findings-and-fixes.md).
- **Evidence style:** source-only (symbol + live-caller chain). No dispatcher or `--seed 1` runtime probe was executed in this batch; runtime behaviour is **not re-probed** (see [verification.md](verification.md)).

## Stage documents

1. [Orientation](stage-1-orientation.md) - pass order, review state, payroll inputs.
2. [Delegation night](stage-2-delegation-night.md) - `advanceDelegationNight` fail-closed.
3. [Performance night](stage-3-performance-night.md) - `advanceWorkerPerformanceNight` position.
4. [Finance close](stage-4-finance-close.md) - `createFinanceSystem` after labour.
5. [Payroll](stage-5-payroll.md) - `settleWorkerPay` consumes reviewed outputs.
6. [Fail-closed probe](stage-6-fail-closed-probe.md) - unreviewed critical work.
7. [Reorder probe](stage-7-reorder-probe.md) - swapping the pass order.
8. [Evidence and settlement](stage-8-evidence-settlement.md) - ledger and score evidence.

## Design sources

- `lat.md/finance-night.md#Insurance and payroll`
- `lat.md/finance.md#Night settlement`
- `lat.md/community-welfare.md#Owner work capacity`
- `README.md` (root)
