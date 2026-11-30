# Stage 9: Specific duties: trade, lend/borrow and donation — Neighbour farmer

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Buy/sell | `community.ts:726-799` engine-derived standing price with ledger/inventory settlement. | source-verified | pass |
| Lend/borrow | `community.ts:986-1115` `share_equipment`/`return_equipment` with due day, condition, fee and return state. | source-verified | pass |
| Donation | `community.ts:1195-1371` `donate` with intake cap, duplicate guard and NAV-neutral standing (`commitDonation` at `:218-267`). | source-verified | pass |
| Role boundary gap | `trade_with_neighbour` (`:726-756`) accepts any neighbour kind; `neighbour-coop` (coop), water body, town and food bank can be arbitrary cash counterparties. | source-verified | open gap |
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

Each duty persists state and settles correctly; the kind allow-list gap should be fixed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `community.ts`, `community.ts`, `credit.ts`, `delegation.ts`, `elevator.ts`, `labor-system.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
