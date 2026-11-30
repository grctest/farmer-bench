# Stage 1: Identity, role and reachability — co-op vs competitor — Cooperative representative

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Co-op identity | `neighbours.json` `neighbour-coop` kind coop, 4.2 km north, standing 50; `catalog/community.ts#loadCommunityCatalog` loads once with unique-id validation. | source-verified | pass |
| Resolution & channel | `community.ts#findNeighbour`; `tools/registry/community.ts:357` `get_community`; `:373` `deliver_to_coop` for `coop_contract` channel; `coop.ts:26,29` `COOP_DELIVERY_BUYER_ID`/`COOP_NEIGHBOUR_ID`. | source-verified | pass |
| Competitor distinct | `competitors.json` `npc-prairie` 'Prairie Grain Partners' (1120 acres, NAV 780000000¢, corn/soybean, aggressive) — a separate competing NPC, not the marketing partner. | source-verified | pass |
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

The co-op is a member channel/neighbour and `npc-prairie` is an unrelated competitor; no alias conflates them.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
