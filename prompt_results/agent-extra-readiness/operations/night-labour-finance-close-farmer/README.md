# Night-labour-finance-close farmer — readiness audit index

Scope: one narrow systems lens — **do the delegated-labour, worker-performance and finance Night passes run in a fixed order and fail closed on unreviewed critical work, with payroll and scoring that an agent can observe and trust across a fixed `--seed 1` season?** The audit adopts an AI-agent persona that hires hands, assigns a critical chore, leaves it unreviewed (and separately verifies it), advances Nights, and watches delegation state, payroll, performance, NAV and notices settle. It also tries to reorder the passes. It does not audit broad farm profitability, home life, succession, or unrelated compliance trees (prompt §5).

## Probe setup

All observed results below come from real runs of the workspace tree with the repaired Bun (`export PATH="/workspace/.tools:$PATH"`, Bun 1.4.4) and the unique data dir `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-16`. No live model provider was invoked. Probe scripts are small TypeScript files under `/tmp/opencode/probe-operations-16/probes/` that import the live source by absolute path and drive `createRun → createSession → invokeTool` (plus direct `buildObservation`, `computeNav`, `runTick`). Outputs were printed as JSON; no report value was hand-authored. **No `src/`, `tests/`, `lat.md/` or code file was modified, and nothing was committed.** Probe artifacts were kept in `/tmp` only.

| Probe | Command | Observed result |
|---|---|---|
| Environment / plumbing | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases, `finalClock {yearIndex:0,day:2,phase:"morning",ticks:4}` |
| P1 — orientation | `bun .../p1-orientation.ts` | 427 tools; observation keys have no pass-order/settlement field; `get_observation` keys `cashFlow`,`finance`,`readiness`; `verify_task`/`assign_task` hidden on fresh farm but `set_autonomy_policy`/`get_worker_performance`/`pay_payroll` exposed; `CANONICAL_SYSTEM_ORDER` labor=9, finance=13 |
| P2 — fail-closed vs reviewed | `bun .../p2-failclosed.ts` | critical `night_check` day 1 → morning day 3: unreviewed task `failed`, perf 0.68, delegationQuality 0.3; reviewed task `verified`/`reviewed_ok`, perf 0.88, delegationQuality 1; **wagesPayable 18000, cash 9936222, nav 21152114 identical in both** |
| P3 — reorder | `bun .../p3-reorder.ts` | swapping `labor`/`finance` then `runTick` → `tick systems must follow canonical order; markets is out of order`; dropping finance → `tick systems must match the expected set exactly; missing [finance]`; no tool exists to reorder passes |
| P4 — fixed-seed year | `bun .../p4-year.ts` | delegated year stops at `end_day:BANKRUPT`, tick 624/day 157, wagesPayable 942000, cash −2080546 in **both** review branches; nav 4001117 identical |
| CLI no-op year | `bun run farmbench run --seed 1` | exit 0, `steps:1460`, `finalHash:8a648f99…`, `navCents:19359296` |
| P5/P7 — observability | `bun .../p5-observability.ts`, `bun .../p7-observability-direct.ts` | pre-Night `reviewBacklog {criticalUnreviewed:1}` + alert; post-fail `reviewBacklog:null`, no alert/notice names the task; only `TASK_VAGUE` notice; pass-order keys `[]` |
| P6/P8 — payroll inputs | `bun .../p6c-debug.ts`, `bun .../p8-obligations.ts` | day 3: `wagesPayableCents:18000`, `payrollDueDay:1`, `get_upcoming_obligations` `items:[]`, `totalCents:0`; `Observation.cashFlow.payableCents:0` |

## Stage documents

1. [Orientation](01-orientation.md) — what an agent can see about night-pass order, review state and payroll inputs before acting.
2. [Delegation night](02-delegation-night.md) — does `advanceDelegationNight` fail closed on unreviewed critical work?
3. [Performance night](03-performance-night.md) — does `advanceWorkerPerformanceNight` run after delegation, in its fixed slot?
4. [Finance close](04-finance-close.md) — does `createFinanceSystem` settle only after the labour/delegation passes?
5. [Payroll](05-payroll.md) — does `settleWorkerPay` consume reviewed delegation outputs, once per night?
6. [Fail-closed probe](06-fail-closed-probe.md) — inject unreviewed critical delegation; does payroll/scoring block or silently change?
7. [Reorder probe](07-reorder-probe.md) — swap the pass order; does payroll or scoring change incorrectly?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed year show ordered passes and fail-closed review in the settled ledger and score?

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High** — fail-closed review has no financial teeth: an unreviewed critical task is marked `failed` but full wages pay and NAV is unchanged (`settleWorkerPay` never reads review state).
2. **High** — the fail event is invisible after the fact: the `reviewBacklog` alert disappears and no notice names the failed task, so an agent must proactively query `get_task_queue` to learn review failed.
3. **Medium** — wages payable never reaches the payable wall: `payrollDueDay` is the accrual day, so `upcomingObligationItems` drops it as past-due; `get_upcoming_obligations` and `Observation.cashFlow` both report 0 with $180 owed.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md` (per prompt §1; `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` not read). Primary anchors: `lat.md/finance-night.md#Insurance and payroll`, `lat.md/finance.md#Night settlement`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/scheduler.md#Supervisor hierarchy`, `lat.md/machinery-labor.md#Worker performance and coaching` and `#Labor`, `lat.md/simulation.md#Tick ordering` and `#Phase clock`, `lat.md/design-decisions.md#Hash order`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Machinery and labor`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/agent-readiness.md#Agent readiness audits`.
