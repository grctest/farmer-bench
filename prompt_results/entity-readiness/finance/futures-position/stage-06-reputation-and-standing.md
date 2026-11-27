# Stage 06 — Reputation and standing

**Verdict: Functional (with the readout caveat FUT-01).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `COUNTERPARTY` registry | `engine/reputation.ts#COUNTERPARTY` at `18-42` | Closed keys: elevator, elevatorStaff, processor, landlord, vet, agronomist, cropConsultant, nutritionist, contractor, beekeeper, workers, regulator, coop, coopContract, inputSupplier | S |
| `reputationPriceMultiplier` / `reputationTermsMultiplier` / `reputationServiceFeeMultiplier` | `reputation.ts:106-126` | Bounded 0..100 score; price 0.95–1.05, terms 0.9–1.1, service fee mirrors price; neutral 50 = 1.0 | S |
| `recordDefaultReputation` remembered | `reputation.ts#recordDefaultReputation` at `255-267`; forward caller `marketing-contracts.ts:941,1281` | Adds `defaults` count and -25/-30 hit; persisted on counterparty record | S |
| Standing changes futures terms from persisted state | `market-system.ts#futuresMaintenanceFloorCents` at `968-977` | `standingFactor = 1 + (50 - score)/500` from `getReputationScore(state, COUNTERPARTY.processor)` | S |

## Complete trace

- **Read / tools**: `get_reputation` (`tools/registry/info-*`), `get_futures_positions` (`quotes.ts:589`), `get_lender_status` (`finance.ts:1029`).
- **Handler / engine mutation**: `reputation.ts#adjustReputation` (bounded write, `lastReason`), `#recordSaleReputation` (`245`), `#recordDefaultReputation` (`255`).
- **Night caller**: `market-system.ts#enforceFuturesMaintenance` reads the persisted processor score through the floor helper (`968-976`).
- **Persisted state / invariants**: `state.reputation`; `invariants-community.ts#assertCommunityStanding` (CA `invariants.md`).
- **Observation / alert**: `MARGIN_LIQUIDATION` notice (`market-system.ts:1026`); FUT-01 means the published floor in `get_futures_positions` does not reflect the uplift.
- **Ledger / NAV**: no reputation NAV bucket (CA `reputation.ts:6-7`); standing changes prices/terms only.
- **Evidence class**: S; no runtime probe.
