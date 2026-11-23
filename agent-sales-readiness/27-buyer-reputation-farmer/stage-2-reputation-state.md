# Stage 2 — Reputation state

The agent needs scores that are real, persisted and mutable, not a derived display value. This largely holds: `COUNTERPARTY` names nine seeded counterparties, `adjustReputation` performs a bounded immutable state mutation with several live callers, and two tools read it back. The defects are structural — a missing `'buyer'` key, five dead aliases, and four uncoordinated state tracks that make "reputation" mean different things in different sale paths.

## What works

- `COUNTERPARTY` (`src/farmbench/engine/reputation.ts:18-28`) lists `elevator`, `processor`, `landlord`, `vet`, `contractor`, `workers`, `regulator`, `coop`, `input_supplier`. `createReputationState` (`:258-266`) pre-seeds each at `DEFAULT_REPUTATION_SCORE = 50` (`:35`), and opening state calls it with all counterparties plus neighbours (`src/farmbench/engine/scenario.ts:477-480`). Scores are genuinely persisted in `state.reputation` (`src/farmbench/engine/state/types.ts:423-424`).
- `adjustReputation` (`:119-151`) validates inputs, clamps to `REPUTATION_MIN_SCORE`/`MAX_SCORE` 0..100 (`:38-40,269-275`), increments `defaults` when the reason contains "default" and `violations` on negative deltas, stamps clock coordinates, and returns a new state. Live callers assign the result: `compliance.ts:331,459,610`, `finance/compliance-night.ts:119`, `livestock.ts:616`, and the reputation recorders at `reputation.ts:160,170,185,200,207,222`.
- `getCounterpartyReputation` (`:84-92`) has real production readers in machinery (`src/farmbench/tools/registry/machinery.ts:92,795`), land auctions (`.../land-auctions.ts:492`) and community (`.../community.ts:84,543`) — reputation is consumed beyond this persona's sales path, so it is not a display-only field.
- `reputationReport` (`:226-255`) returns a sorted, fully-populated report; its production readers are `get_reputation` (`community.ts:99`) and `get_observation` (`registry/observe.ts:1139`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]

## What is broken or missing for an AI agent

- **No `'buyer'` counterparty key.** `COUNTERPARTY` ends at `input_supplier` (`reputation.ts:18-28`). The buyer-reputation persona's primary subject — the forward-contract buyer — is an arbitrary catalog `channel.id` supplied by `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:886-889`). Such a buyer has no persisted record until `adjustReputation` creates one via `getCounterpartyReputation` fallback (`:84-92`), so `get_reputation` reports a neutral phantom before any interaction.
- **Five published aliases have no live caller.** `updateReputation`, `getReputation`, `reputationScore`, `defaultReputation` and `priceMultiplierForReputation` (`reputation.ts:277-286`) are exported but unused anywhere in `src/` or `tests/`. They inflate the public API (`src/farmbench/public/engine.ts` re-exports the module) without conducting any state or price.
- **Four uncoordinated tracks.** Reputation score (`state.reputation`), `counterpartyStanding` (`extendedSystems.marketSalePaths`), `blacklistedBuyers` (same seam) and apiary `buyerStanding.band` (`state.apiary[*]`) are all updated by different paths with different defaults: neutral 50 for reputation, 70 for standing (e.g. `marketing-contracts.ts:595-596`), and `'reliable'` for honey (`registry-livestock-sales.ts:467-479`). A single default diverges them (Stages 5–7). [[lat.md/marketing-channels#Forward contracts and collections]]
- **`recordDefaultReputation` does not itself gate access.** It only calls `adjustReputation` with `−25`/`−30` and reason `'forward contract defaulted'` (`reputation.ts:164-176`). Callers must separately mutate `blacklistedBuyers` and `counterpartyStanding` (Stage 5).

## How to fix

1. Add `buyer: 'buyer'` (or derive canonical buyer ids from the contract catalog) to `COUNTERPARTY` and seed those records in `createReputationState` / `scenario.ts:477-480`.
2. Remove the five unused aliases at `reputation.ts:277-286`, or route the live code through them so there is one canonical name.
3. Unify the four tracks behind one `getCounterpartyStanding(state, id)` helper so price, terms, blacklist and honey access read the same score; keep the defaults consistent.

## Evidence

Source-verified: `reputation.ts:18-28,35,38-40,84-92,119-151,164-176,226-275,277-286`; `state/types.ts:288-290,423-424`; `scenario.ts:477-480`; `machinery.ts:92,795`; `land-auctions.ts:492`; `community.ts:84,99,543`; `registry/observe.ts:1139`; `registry/markets.ts:886-889`. Runtime probe unavailable (canonical-JSON failure), see folder README.
