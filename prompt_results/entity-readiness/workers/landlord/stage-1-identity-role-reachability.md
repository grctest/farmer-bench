# Stage 1: Identity, role and reachability — flag the missing named ID — Landlord

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Reputation key | `reputation.ts:18-42` `COUNTERPARTY.landlord='landlord'`; `tools/registry/community.ts:289` `get_reputation` exposes it. | source-verified | pass |
| Named lessor now exists | `catalog/data/community/landlords.json` `landlord-hansen` (40 acres); `lease-shared.ts:11` `NAMED_LANDLORD_ID`; `scenario.ts:375` stamps `landlordId`; `reputation.ts:167-180` `landlordReputationKey`. The prompt premise 'no named landlord ID' is stale. | source-verified | now fixed |
| Negotiation reachability | `tools/registry/advanced-systems.ts#open_negotiation` provider-visible with profile `neg-landlord-standard`; no forged ID needed. | source-verified | pass |
| Key divergence gap | `advanced-systems.ts:381-388` `open_negotiation` reads generic `COUNTERPARTY.landlord`, while leases/NAV use `landlordReputationKey` — see LD-01. | source-verified | open gap |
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

The named lessor is reachable; the negotiation session starts from the wrong standing key.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LD-01`. No runtime provider or full suite was run.
