# Stage 1 — Orientation

The agent needs to see due collections, buyer reputation and default markers before forcing a default. **Partly ready:** standing, blacklist and notices are readable through dedicated tools and result data, but `buildObservation` has no due-collection, marker or default-alert slice.

## What works

- `get_market_standing` (`src/farmbench/tools/registry/market-channels.ts:222-242`) returns `defaults`, `blacklistedBuyers`, `counterpartyStanding` and `directSales`; `get_programs` reads `programsState.applications`, where `buyer_default:<contractId>` markers live (`src/farmbench/engine/marketing-contracts.ts:104-106,1173-1177`).
- `get_reputation` (`src/farmbench/tools/registry/community.ts`) and `buildObservation`'s reputation view (`src/farmbench/engine/observe.ts:1138-1147,1263`) surface the priced counterparty score. [[lat.md/community-welfare#Counterparty reputation]]
- Default and write-off notices are emitted with codes `BUYER_DEFAULT`, `BUYER_DEFAULT_WRITE_OFF`, `COLLECTION_PENDING` and `CONTRACT_DEFAULT` (`src/farmbench/engine/marketing-contracts.ts:853-886,1201-1211`).

## What is broken or missing for an AI agent

- **F-02:** `buildObservation` (`observe.ts:1179-1249`) has no due-collection schedule, `buyer_default:` marker or default-alert slice; the agent must call several tools and infer the marker from raw program applications.
- Two standing stores disagree: `counterpartyStanding` (`market-channels.ts:235-236`) versus `reputation.counterparties[id].score` (`reputation.ts:95-112`); neither tool reconciles them.

## How to fix

1. Add `dueCollections`, `buyerDefaultMarkers`, `blacklist` and `reputationScore` to `buildObservation` with an enabling link to `appeal_contract_default`.
2. Publish a single reconciled buyer-standing view used by both `get_market_standing` and `get_reputation`. [[lat.md/tool-catalog#Observation and memory]]

## Evidence

Source-verified: `market-channels.ts:222-242`; `marketing-contracts.ts:104-106,853-886,1173-1177,1201-1211`; `observe.ts:1138-1147,1179-1249,1263`; `reputation.ts:95-112`. Fixed-seed probe unavailable (F-06). [[lat.md/marketing-channels#Forward contracts and collections]]
