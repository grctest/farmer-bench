# Stage 12: Economics, profit, invariants and repeatability — Milker

**Stage verdict: Not verifiable beyond source.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Accounting path | `labor.ts#settleWorkerPay` accrues wages; `labor-system.ts:1057-1061` posts to `wagesPayableCents`; `labor-payroll.ts#pay_payroll` debits cash once. | source-verified | pass |
| Quality deductions | `dairy-operations.ts#sccPriceAdjustmentCentsPerCwt` and grade gates reduce real sale value; `scoring.ts#scoreFarmRun` values assets/NAV. | source-verified | pass |
| Settlement, invariants & durability | `src/farmbench/engine/tick.ts:20-35` canonical 16-system order; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts:176,257-259,400-428`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

Technical support is source-supported; entity-level profitability requires an authorized fixed-seed run and is not claimed here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
