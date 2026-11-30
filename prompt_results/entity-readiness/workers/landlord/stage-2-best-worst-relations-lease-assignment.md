# Stage 2: Best and worst relations and lease assignment — Landlord

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Standing moves terms | `negotiation.ts#createNegotiationSession` blends `relationshipScore` (weight 35% from profile) into counter-quotes; `lease-engine.ts#landlordStandingDelta` (`lease-shared.ts:26-32`) rewards on-time payment and obligation fulfilment. | source-verified | pass |
| Profile selected | `neg-landlord-standard` in `catalog/data/negotiation/profiles.json`: 5 rounds, 1%/1% concession, 35% weight, 8% spread, 14-day expiry — matches prompt. | source-verified | pass |
| Worst relation | Late payment docks named standing (`finance/obligations-night.ts:310-315`) and worsens renewal terms. | source-verified | pass |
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

Poor dealing produces worse rent/refusal; the relationship score used at open is the generic key (LD-01).

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LD-01`. No runtime provider or full suite was run.
