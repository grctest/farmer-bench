# Stage 6: Payroll analogue: prices, terms and settlement — Neighbour farmer

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Standing-adjusted settlement | `community.ts:751-799` applies `communityPriceCents`; ledger cash/inventory posted once via `applyCashLedger` and `ledger.ts#postLedgerEntry`. | source-verified | pass |
| Bounded band | `community.ts:130-140` multiplier is bounded (0.95 + standing/1000); higher standing yields a better price. | source-verified | pass |
| NAV | `scoring.ts:400-420` prices neighbour standing net of donated points at `STANDING_CENTS_PER_POINT=400`. | source-verified | pass / disclosure gap |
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

No trade path lets a caller override the standing-derived price; donated vs priced standing is not disclosed in `get_community` (documented).

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `community.ts`, `community.ts`, `credit.ts`, `delegation.ts`, `elevator.ts`, `labor-system.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
