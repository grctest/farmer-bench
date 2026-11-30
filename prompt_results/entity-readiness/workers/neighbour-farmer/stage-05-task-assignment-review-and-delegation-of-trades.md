# Stage 5: Task assignment, review and delegation of trades — Neighbour farmer

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Validation before mutation | `tools/registry/community.ts:726-799` `trade_with_neighbour` validates neighbour, product and quantity; price engine-derived; buy/sell post through ledger. | source-verified | pass |
| Authority | `ORG_OWNER_ID` (`delegation.ts:30`) governs commitment; `canSupervise` checks non-owner actors (`community.ts:184-191`). | source-verified | pass / gap CR-02 |
| Lend/borrow reviewed | `community.ts:986-1115` `share_equipment`/`return_equipment` move a real machine with fee and due-day; caller fee ignored. | source-verified | pass |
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

A rejected trade rolls back without moving inventory or cash; omission of `actingAs` defaults to the owner (documented gap).

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `community.ts`, `community.ts`, `credit.ts`, `delegation.ts`, `elevator.ts`, `labor-system.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
