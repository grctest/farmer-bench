# Stage 1 — Identity, role and reachability

The food bank is a real catalog neighbour and is exposed by `get_community`, but the documented `counterpartyKind` classifier does not exist for neighbours and the provider-facing schemas omit the neighbour id.

Baseline: seed 1 / standard / opening `standard` / 365 days, source-only, runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `neighbour-foodbank` loads with kind `food_bank`, 3.1 km south, standing 50 | committed-artifact + source-verified | `src/farmbench/catalog/data/community/neighbours.json:62-71`; `src/farmbench/catalog/schemas.ts:615-622` (`NEIGHBOUR_KINDS`), `:653` (standing 0..100); `src/farmbench/catalog/community.ts:9-13` (`loadCommunityCatalog`) | Pass |
| Catalog validated once, ids unique | source-verified | `src/farmbench/catalog/community.ts:27-44` (`assertCommunityReferences`); `src/farmbench/catalog/loader.ts:222`, `:511-526` | Pass |
| Loaded catalogue seeds live `state.neighbours` | source-verified | `src/farmbench/engine/scenario.ts:466-479` (`catalog.community.neighbours.map(createNeighbourState)`); `src/farmbench/engine/community.ts:140-170` | Pass |
| `findNeighbour` resolves it uniquely | source-verified | `src/farmbench/engine/community.ts:173-178` (first `.find`); id uniqueness enforced by `src/farmbench/engine/state/invariants-community.ts:13-55` (`assertCommunity`) | Pass |
| `get_community` exposes id/name/kind/standing/distance/bearing | source-verified | `src/farmbench/tools/registry/community.ts:139-150` (`get_community`, order 84, phase `*`); `src/farmbench/engine/community.ts:263-297` (`communityReport`) | Pass |
| Donation outlet provider-visible, registered exactly once | source-verified | `src/farmbench/tools/registry.ts:182` (spread `communityToolEntries`), `:380-429` (`TOOL_REGISTRY`), `:432-441` (duplicate-name assertion), `:520-522` (`providerVisibleTools`), `:586-643` (`exportToolSchemas`) | Pass |
| `counterpartyKind` classifies food_bank vs buyer/co-op | source-verified | `src/farmbench/engine/negotiation.ts:224` (only a negotiation-session field copied from `profile.counterparty_kind`); `src/farmbench/engine/state/advanced-systems-state.ts:70` (union `supplier|buyer|landlord|labour`); `src/farmbench/engine/reputation.ts:18-28` (`COUNTERPARTY` has `coop`, no `food_bank`) | **Fail** — no such classifier for neighbours |
| No alias collapses food bank into a sale channel | source-verified | `src/farmbench/tools/registry/community.ts:326-478` (`trade_with_neighbour`, action restricted to `buy`/`sell` at `:412-418`); `:547-667` (`donate`, separate tool ignoring `action`) | Pass |
| Native tool schema can address the food bank | source-verified | `src/farmbench/tools/input-schema-fallbacks.ts:422-571` (`COMMON_TOOL_ARG_KEYS` has `product`, `quantity`, `amountCents` but no `neighbourId`/`recipient`); `:574-590` (`fallbackArgKeysFor('donate')` → `['action']` + common); `src/farmbench/tools/registry.ts:243-256` (`fallbackInputSchema`, `additionalProperties:false`); `:605-630` (exported schema) | **Fail** — see FB-02 |

## Full operational trace

- **Public tool / action + exact schema.** `get_community` (`domain:'community'`, `action:'get_community'`, `phase:'*'`, no args) and `get_reputation` (`action:'get_reputation'`, aliases `counterpartyId|counterparty_id|id`, `src/.../tools/registry/community.ts:99-135`). Exported schema is the closed generated fallback; `neighbourId` is absent from every community mutation schema (`input-schema-fallbacks.ts:422-590`).
- **Registration / availability predicate.** `communityToolEntries` at `src/.../tools/registry/community.ts:95`; assembled at `src/.../tools/registry.ts:182`; `TOOL_BY_NAME` throws on duplicates (`:432-441`); all community tools have no `available`/`prerequisite` predicate, so `availableToolsForState` (`:498-517`) admits them in any state; phase `M/A/E` for mutations, `*` for reads. `providerVisibleTools` (`:520-522`) keeps them visible (no `placeholder`).
- **Handler.** `get_community` invokes `communityReport(state)` (`community.ts:145-149`); `findNeighbour` at `community.ts:173-178`; donation/trade handlers at `tools/registry/community.ts:332-477` and `:553-665`.
- **Engine mutation.** None on read. Catalog → state seeding is `createNeighbourState` (`engine/community.ts:140-170`) from `scenario.ts:466-479`.
- **Scheduler / Night caller.** `communityComplaintsNight` (`engine/finance/lifecycle-night.ts:17-22`) → `applyCommunityComplaintEvents` (`engine/community.ts:875-971`) runs each Night via `finance-system.ts:112` and `runTick`. It docks standing but does not create or mutate a donation record.
- **Persisted state + invariants.** `NeighbourState.id/name/kind/distanceKm/bearing/standing` validated by `assertCommunity` (`engine/state/invariants-community.ts:8-57`), uniqueness at `:13-55`; snapshot/persistence hooks in `persistence/snapshot-storage.ts`. Standing is persisted; food-bank identity is stable across ticks.
- **Observation / alert.** `get_community` and `get_reputation`; `communityAlerts` (`engine/community.ts:974-1005`) wired into `observe-views.ts:2161`; but `Observation.environmentalQuality.neighbours` (`observe-views.ts:1075-1081`) exposes only `id`, `distanceKm`, `bearing`, `sensitiveCrop`, `standing` — no `name`/`kind`.
- **Ledger / NAV settlement.** None for identity; standing is priced later (see stage 3/12).
- **Exact source symbols.** As listed in the matrix; evidence class **source-verified** except the catalog row, which is **committed-artifact** + source-verified.

## Seven gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partial | One registry entry, right domain/phase, provider-visible; exported schema cannot express `neighbourId` (FB-02) |
| Reachable | Partial | No hidden state predicate; native callers blocked by schema (FB-02); no kind gate (FB-06) |
| Executed | Pass | Dispatcher `tool.invoke` at `dispatcher.ts:1385-1389` reaches real handlers |
| Effective | Pass | `communityReport` returns the real food-bank record |
| Observable + recoverable | Partial | `get_community` complete; prompt observation omits kind/name (FB-07) |
| Settled + durable | Pass | Neighbour record persisted and invariant-checked |
| Repeatable + economical | Pass | Read is idempotent by construction |

Findings: **FB-02 (High)**, **FB-06 (Medium)**, **FB-07 (Low)**.
