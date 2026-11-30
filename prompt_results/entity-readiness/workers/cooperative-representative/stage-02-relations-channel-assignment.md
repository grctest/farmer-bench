# Stage 2: Best and worst relations and channel assignment — Cooperative representative

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Band & premium gate | `community.ts:119` `communityStandingBand`; `tools/registry/community.ts:534-542` premium 2% (`markets.json:46`) only when `getBuyerStanding(COOP_DELIVERY_BUYER_ID).band === 'trusted'` (≥85). | source-verified | partially fixed / gap CR-01 |
| Worst relations | Missed deliveries/calls reduce standing through `coop-system.ts` and `community.ts#adjustNeighbourStanding`; low standing reduces contract access and premium. | source-verified | pass |
| Terms | `buyer-standing.ts#getBuyerStanding` blends reputation, delivery standing, compliance and blacklist into price/terms multipliers. | source-verified | pass |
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

Standing changes premium only in the top trusted band; the two standing stores are mirrored but not identical (CR-01).

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `CR-01`. No runtime provider or full suite was run.
