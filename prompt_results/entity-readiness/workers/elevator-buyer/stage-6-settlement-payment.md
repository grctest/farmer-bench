# Stage 6: Payroll analogue: receipt, payment and settlement — Elevator buyer

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Authoritative ticket | `elevator.ts:871-935` `buildSettlementTicket` applies shrink, drying, grade, dockage, inspection and queue-idle deductions; handling `ELEVATOR_HANDLING_CENTS_PER_BU=3` (`:53`). | source-verified | pass |
| Single posting | `tools/registry/logistics.ts` `settle_elevator` posts cash/receivables once through `postLedgerEntry`; `scoreFarmRun` includes the result. | source-verified | pass |
| Replay guard | `elevator.ts#elevatorSettlementTicketId`, `ALREADY_SETTLED` in logistics, and duplicate-ticket invariant (`state/invariants.ts:644-674`). | source-verified | pass / gap EL-04 |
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

A ticket cannot be replayed for double payment through `settle_elevator`; the co-op preview carries no persisted ticket id.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `EL-04`. No runtime provider or full suite was run.
