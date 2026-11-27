# Stage 2 — Reputation state

`COUNTERPARTY` scores are real, bounded, persisted state (`state.reputation.counterparties[*].score`) that sales mutate through `recordSaleReputation` and `recordDefaultReputation`. The defect is structural: four parallel standing tracks with inconsistent sources and defaults coexist, and the reputation record has no canonical `buyer` key.

## What works

- `COUNTERPARTY` (`src/farmbench/engine/reputation.ts:18-28`) names nine well-known ids; `createReputationState` (`:258-266`) seeds them at `DEFAULT_REPUTATION_SCORE = 50` (`:35`).
- `adjustReputation` (`:119-151`) writes a bounded, deterministic record with `score`, `defaults`, `violations`, timestamps and `lastReason`; `reputationReport` (`:225-255`) publishes a sorted view.
- `recordSaleReputation` (`:154-161`) has live callers in spot (`markets-tool-sell-spot.ts:497-501`), forward (`marketing-contracts.ts:1215`), elevator (`logistics.ts:1205-1209`), direct and livestock paths; `recordDefaultReputation` (`:164-176`) is called at `marketing-contracts.ts:900,1168`. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- `getCounterpartyReputation` falls back to a neutral record for unseen ids (`:83-100`), so contract buyers get a deterministic score. [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- Four uncoordinated tracks exist: `state.reputation.counterparties[*].score` (neutral 50), `extendedSystems.marketSalePaths.counterpartyStanding[*]` (default 70), `marketSalePaths.blacklistedBuyers` and `apiary[*].buyerStanding.band` (default `'reliable'`). One default updates three of them differently. (F-04)
- `elevator` settlement builds `buyerScore` as the average of reputation and `counterpartyStanding` (`logistics.ts:892-901`), while forward settlement uses reputation alone (`marketing-contracts.ts:936-940`) and `sell_direct` passes standing into a field documented as reputation (`market-channels.ts:573-580`). (F-05, F-07)
- `COUNTERPARTY` has no `'buyer'`; arbitrary contract buyer ids have no seeded record, so the agent sees a phantom neutral 50 until a settlement occurs. (F-04)
- Five aliases (`updateReputation`, `getReputation`, `reputationScore`, `defaultReputation`, `priceMultiplierForReputation`; `reputation.ts:278-286`) are public re-exports with no live production caller. [[lat.md/tool-catalog#Tool catalog#Info, compliance, and systems]]

## How to fix

1. Add a single `getBuyerStanding(state, id)` accessor that derives score, standing band and blacklist from the reputation record, and use it at every settlement site.
2. Seed contract buyer ids in `createReputationState` and keep the apiary band as a clearly separate domain.
3. Delete or route the unused aliases.

## Evidence

`reputation.ts:18-28,35,83-161,225-266,278-286`; `marketing-contracts.ts:892-901,936-940,1168,1215`; `logistics.ts:892-901,1099-1102,1205-1209`; `market-channels.ts:573-580`; `markets-tool-sell-spot.ts:497-501`. Probe unavailable (EIO).
