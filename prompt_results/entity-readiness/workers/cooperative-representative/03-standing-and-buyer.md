# Stage 3 — Standing as the gating credential, and buyer standing

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify `COUNTERPARTY` includes the co-op/buyer key, `get_reputation` reports buyer standing, `adjustNeighbourStanding` moves co-op standing boundedly, `counterpartyKind` classifies the co-op, the contract handler reads standing-derived terms and no caller can inject standing or premium.

## Evidence matrix

| Gate | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Counterparty keys | `get_reputation` | phase `*` | `reputation.ts#COUNTERPARTY` includes `coop: 'coop'` and `coopContract: 'coop_contract'` (`reputation.ts:22-40`); both pre-seeded at 50 (`scenario.ts:806-811`) | none | none | `state.reputation.counterparties` | `get_reputation.report` | none | source-verified |
| Buyer standing read | `get_reputation` | phase `*` | `getCounterpartyReputation` for `coop_contract` reads the **reputation store only** (`registry/community.ts:329-345`); `getBuyerStanding` averages reputation + delivery store (`buyer-standing.ts:144-190`) | none | none | two stores | `get_reputation('coop_contract')` differs from `buildObservation().coop.standing` | none | source-verified |
| Neighbour standing write | `respond_to_complaint`, delivery, default | `adjustNeighbourStanding` (`community.ts:553-576`) | clamps to 0..100 and stamps last interaction | bounded delta | Night default path calls it (`coop-system.ts:496-505`) | `neighbours[].standing` | `get_community` | none | source-verified |
| Classification | (helper) | `counterpartyKind` (`negotiation.ts:33-77`) | `coop_contract`/`coop`/`neighbour-coop` → `coop_buyer`; `npc-*` → `npc_farm` | read-only | - | - | `deliver_to_coop` echoes `counterpartyKind: 'coop_buyer'` | - | source-verified |
| Handler reads terms | `deliver_to_coop` | phase `M/A/E` | reads neighbour standing for premium, buyer standing for suspension (`registry/community.ts:575-581, 711-721`) | premium in settlement price | - | - | response fields | cash | source-verified |
| No caller injection | `deliver_to_coop` | fallback schema rejects unknown keys (`tool-validation.ts`) | `ignoredArgs` lists caller `standing`, `premium`, `price`, `priceCentsPerBu` (`registry/community.ts:571-574`) | caller values never read | - | - | `ignoredArgs` echoed | - | source-verified |

## Findings

- Buyer standing is stored and reported, and `counterpartyKind` classifies the co-op correctly and separately from `npc-prairie`.
- **Defect (COOP-H1):** `get_reputation('coop_contract')` reports the reputation store only, while the observation and the suspension gate use `getBuyerStanding` (average of reputation and delivery stores), and the premium gate reads `neighbour-coop` community standing. Deliveries write the delivery store and `neighbour:neighbour-coop`, never `coop_contract` reputation.
- Caller-supplied standing/premium/price are rejected or ignored; no caller can inject them.
