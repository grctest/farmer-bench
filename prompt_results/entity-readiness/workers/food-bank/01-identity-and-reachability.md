# Stage 1 — Identity, role and reachability

Persona/seed: food-bank donor, `farmbench-audit-foodbank-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

`loadCommunityCatalog` loads `neighbour-foodbank` with kind `food_bank`, 3.1 km south, standing 50; `findNeighbour` resolves it uniquely; `get_community` exposes it; the outlet is provider-visible through `communityToolEntries`; `counterpartyKindForNeighbour` classifies it as a food bank (and `counterpartyKind` returns `unknown` for a neighbour), not a buyer/co-op; no alias collapses the food bank into a sale channel.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified + committed-artifact |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Pass (structure) | source-verified |

## End-to-end trace

- **Public tool/action and schema.** `get_community` (`domain: community`, `action: get_community`, `phase: '*'`, generated read schema); `get_reputation` (`action: get_reputation`, `phase: '*'`, alias group `[counterpartyId, counterparty_id, id]`); `donate` (`action: donate`, `phase: M/A/E`, generated mutation schema). No dedicated `get_food_bank` tool.
- **Registration and availability predicate.** `src/farmbench/tools/registry/community.ts#communityToolEntries` registers `get_reputation` (83), `get_community` (84), `trade_with_neighbour` (85), `donate` (87) exactly once each; no `placeholder`/`available`/`prerequisite`. `src/farmbench/tools/registry.ts#providerVisibleTools`/`#exportToolSchemas`/`#availableToolsForState` and `#TOOL_BY_NAME` duplicate guard admit them.
- **Handler.** `get_community` → `communityReport(state)`; `get_reputation('neighbour:neighbour-foodbank')` → `findNeighbour` + `getCounterpartyReputation` + `counterpartyKindForNeighbour`.
- **Engine mutation.** None for reads. Loading is `catalog/community.ts#loadCommunityCatalog` → `#parseCommunityCatalog` → `#assertCommunityReferences` (unique ids); opening state stamps neighbours via `scenario.ts#buildStartingState` → `createNeighbourState`.
- **Scheduler/Night caller.** None for identity; food-bank intake opens on first `donate`, resets each Night via `finance/lifecycle-night.ts#communityComplaintsNight` → `engine/community.ts#resetFoodBankIntake`.
- **Persisted state and invariants.** `NeighbourState` rows in `state.neighbours`; `assertCommunity` (`invariants-community.ts:17-66`) validates kind/standing/distance/bearing/uniqueness.
- **Observation/alert.** `communityReport.neighbours[]` publishes `id`, `name`, `kind`, `standing`, `pricedStanding`, `donatedPoints`, `band`, `distanceKm`, `bearing`; `get_reputation` publishes `counterpartyKind: 'food_bank'`.
- **Ledger/NAV settlement.** None for identity.
- **Exact source symbols.** `catalog/community.ts#loadCommunityCatalog`, `#assertCommunityReferences`; `catalog/data/community/neighbours.json:62-71`; `engine/community.ts#findNeighbour`, `#counterpartyKindForNeighbour`, `#DONATION_COUNTERPARTY_KINDS`, `#TRADE_COUNTERPARTY_KINDS`, `#communityReport`; `engine/negotiation.ts#counterpartyKind`; `engine/reputation.ts#COUNTERPARTY`, `#recordCommunityReputation`; `tools/registry/community.ts#communityToolEntries`; `tools/registry.ts#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `neighbour-foodbank` loads once, `food_bank`, 3.1 km south, standing 50 | committed-artifact + source-verified | `neighbours.json:62-71`; `#loadCommunityCatalog`, `#assertCommunityReferences` | Confirmed |
| `findNeighbour` resolves it uniquely | source-verified | `community.ts#findNeighbour` single `.find`; unique-id assert at load | Confirmed |
| `get_community` exposes neighbour, band, donated points | source-verified | `communityToolEntries` order 84; `#communityReport` neighbours map | Confirmed |
| Outlet provider-visible, exactly one registration | source-verified | `community.ts` lines 423/492/881/1386; `TOOL_BY_NAME` duplicate guard | Confirmed |
| `counterpartyKindForNeighbour` returns `food_bank`; `counterpartyKind` returns `unknown` for a neighbour | source-verified | `community.ts:113-119`; `negotiation.ts#counterpartyKind` | Confirmed |
| No alias collapses food bank into a sale channel | source-verified | `DONATION_COUNTERPARTY_KINDS` vs `TRADE_COUNTERPARTY_KINDS`; trade returns `INVALID_COUNTERPARTY` for `food_bank` | Confirmed (see FB-L1) |

## Findings

FB-L1 (Low) — the prompt describes the food bank as reachable through `trade_with_neighbour` as well as `donate`; `trade_with_neighbour` deliberately excludes `food_bank`. Doc/prompt premise mismatch, not a simulation defect. Exact fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Verdict

**Fully functional** at source level for identity, uniqueness, classification and reachability; `donate` is the sole outlet. Runtime not re-probed.
