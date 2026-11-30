# Stage 4: Negotiation profile and scheduling of rounds — Landlord

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Profile numbers | `profiles.json` `neg-landlord-standard` 5 rounds, 1%/1%, 35%, 8%, 14-day expiry — all match the prompt. | source-verified | pass |
| Expiry observability | `tools/registry/advanced-systems.ts:137-162` `get_negotiation_status` publishes expiry/rounds; Night sweep expires sessions (`financial-lifecycle.ts:211`). | source-verified | pass |
| No reopen | `submitNegotiationOffer` returns `EXPIRED` (`negotiation.ts:380-385`); no public tool reopens the same session — recovery requires a fresh `open_negotiation`. | source-verified | open gap |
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

Round budget and expiry are the landlord's capacity/fatigue limit; a lapsed session cannot be reopened in place (LD-04).

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LD-04`. No runtime provider or full suite was run.
