# Stage 3 — Living with contracts

**Question:** can the agent roll or cancel when plans change, are shortfalls and force majeure punished/relieved through real postings, and do defaults leave markers?

## Intended behavior (design docs)

`lat.md/marketing-channels.md#Forward contracts and collections` names `contractRollOutcome`, `contractCancelOutcome`, `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`, `BUYER_DEFAULT_HAIRCUT_PCT`, `buyerDefaultKey` and `clearBuyerDefaultMarkers`, and notes exchange-traded brokerage is out of scope. `lat.md/community-welfare.md#Counterparty reputation` says defaults move standing and reputation. `lat.md/events-markets.md#Contracts and futures` pins margin/delivery consequences.

## What works now (seed 1, probes b/b2/g)

| Mechanic | Current source | Probe verdict |
|---|---|---|
| Roll | `roll_forward_contract` `src/farmbench/tools/registry/advanced-systems.ts:861` → `contractRollOutcome` `src/farmbench/engine/marketing-contracts.ts:952` | OK; probe b rolled 10 bu to day 150 at the engine quote: fee 40¢ (4¢/bu default), price delta −210¢, net −250¢, real `marketing`/`cash` posting, contract re-priced and re-dated |
| Cancel | `cancel_forward_contract` `advanced-systems.ts:1000` → `contractCancelOutcome` `marketing-contracts.ts:999` | OK; probe b cancelled 10 bu: buyback 4,770¢, net +60¢ posted to cash, contract closed `defaulted` |
| Limit order honesty | `place_limit_order` `src/farmbench/tools/registry/markets.ts:765` | OK; notice-only with `fillSimulated:false`, `cashEffectCents:0` — no fake fill (CDM-09, Medium FIXED) |
| Shortfall penalty | `settleDueForwardContracts` `marketing-contracts.ts:805-853` | OK; probe g: 100 bu undelivered → status `defaulted`, settlement −47,500¢ = 100 × (spot 460 + 15), real `marketing` debit / `cash` credit, `assertStateInvariants` OK |
| Seller default markers | `marketing-contracts.ts:854-895` | OK; probe g: standing 70→45, blacklist `['coop_contract']`, reputation 50→25, `lastReason:'forward contract defaulted'` |
| Force majeure (deny) | `claim_force_majeure` `advanced-systems.ts:1140-1191`, `forceMajeureClaimStatus` `marketing-contracts.ts:1047` | OK; probe b: `CLAIM_DENIED`, `status:NOT_FILED`, three caller booleans reported in `ignoredArgs` |
| Force majeure (grant) | `advanced-systems.ts:1193-1232` | OK; probe b2: recorded filing + inspector notice → `ACT_OF_GOD`, contract `settled`, `INV OK`. Caller booleans ignored (CDM-02, High FIXED) |

## What is broken or missing now

- **CDM-14 (Low, NEW): seller-side shortfall emits no notice.** The buyer-default path emits `BUYER_DEFAULT` and `COLLECTION_PENDING` notices (`marketing-contracts.ts:609-630`), but the symmetric seller-shortfall path (`marketing-contracts.ts:854-895`) posts the penalty and default markers with no `notices` push. Probe g: `notices` filtered for DEFAULT/SHORTFALL is empty even though the contract is `defaulted`, standing dropped, and cash fell 47,500¢. `buildObservation` and `get_notices` therefore cannot surface a default that just happened; the agent only sees it by reading contract status or `get_reputation`.
- **CDM-16 (Low, NEW): force-majeure relief books a fictional delivery.** A granted claim writes `status:'settled'`, `deliveredQuantity = contract.quantity`, `grossDeliveredQuantity = contract.quantity`, `settlementCents: 0` (`advanced-systems.ts:1193-1202`). This is the only shape the invariant accepts (`src/farmbench/engine/state/invariants.ts:1121-1125`), so it ticks cleanly, but any downstream reader of `deliveredQuantity` counts undelivered bushels as delivered and no reputation/ledger entry records the relief (also noted in the sibling audit CH-18).
- **CDM-18 (Low, NEW): cancel skips the default cascade.** `cancel_forward_contract` writes `status:'defaulted'` and `shortfallQuantity = remaining` (`advanced-systems.ts:1094-1099`) but never calls `recordDefaultReputation` or updates `counterpartyStanding`/`blacklistedBuyers`, unlike a real shortfall (`marketing-contracts.ts:854-895`). A cancelled contract is booked as a default without being recorded as one.

## Exact fixes

1. Push a `FORWARD_SHORTFALL` / `CONTRACT_DEFAULT` notice in the seller-shortfall branch (`marketing-contracts.ts:854-895`) naming contract id, shortfall quantity and penalty cents, so observation surfaces it (CDM-14).
2. Add a `relieved` contract status accepted by `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:1088-1135`) and write it from `claim_force_majeure`; alternatively post a zero-value relief ledger entry and a `FORCE_MAJEURE_RELIEF` reputation note so excused non-delivery is distinguishable from performance (CDM-16).
3. Either treat cancellation as a neutral close (write a distinct `cancelled` status and a `CONTRACT_CANCELLED` notice only, which the tool already emits) or apply the same default markers a shortfall applies; do not leave a `defaulted` status with no default record (CDM-18).
