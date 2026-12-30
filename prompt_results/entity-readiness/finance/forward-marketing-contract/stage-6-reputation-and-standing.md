# Stage 6 — Reputation and standing

Scope from section 3.6: `COUNTERPARTY`, `reputationPriceMultiplier` / `reputationTermsMultiplier` / `reputationServiceFeeMultiplier` and `recordDefaultReputation` change the terms from persisted standing, not a caller label; a default is remembered.

## Evidence matrix

| Trace leg | Evidence (exact symbol) | Evidence class |
|---|---|---|
| Counterparty keys | `src/farmbench/engine/reputation.ts#COUNTERPARTY` (`elevator`, `elevatorStaff`, `processor`, `landlord`, `coop`, `coopContract`, `inputSupplier`, `regulator`, …); buyer channel ids resolve through `src/farmbench/engine/buyer-standing.ts#buyerStandingKey` / `#standingKeyForBuyer` | source-verified |
| Single standing read | `buyer-standing.ts#getBuyerStanding` blends persisted reputation (`counterpartyReputationMultipliers`), delivery standing, regulator compliance factor and the persisted blacklist; never a caller score | source-verified |
| Multipliers | `reputation.ts#reputationPriceMultiplier` = `0.95 + score/1000` (neutral 50 → 1.0); `#reputationTermsMultiplier` = `0.9 + score/500` (neutral 50 → 1.0); `#reputationServiceFeeMultiplier` = `2 − price` (used on service/input pricing) | source-verified |
| Price effect on forward | `settleDueForwardContracts`: `reputationBasePrice = round(effectiveBasePrice × standing.priceMultiplier)`, then `qualityAdjustedPriceCents(..., lot.grade)` | source-verified |
| Shortfall-terms effect | `shortfallAdder = round(15 × (2 − standing.termsMultiplier))`; standing can move the adder only within ±10% | source-verified |
| Sale reputation write | full delivery with no shortfall calls `buyer-standing.ts#recordBuyerSale` → `reputation.ts#recordSaleReputation` (+1, or +2 when revenue ≥ 50,000¢) | source-verified |
| Default reputation write | `marketing-contracts.ts` calls `reputation.ts#recordDefaultReputation(next, contract.buyer, haircutCents)` only in the `buyerDefaults` branch of `duePayments` | source-verified |
| Default evidence chain | `marketing-contracts.ts#buyerDefaultKey` = `buyer_default:<contractId>`; **no write site** in `src/` (grep only finds the definition, `clearBuyerDefaultMarkers`, and read sites) → branch unreachable in normal play (FWD-07) | source-verified |
| Seller shortfall | writes `sellerShortfallKey` (`seller_shortfall:<id>`), `CONTRACT_DEFAULT` notice, `status: 'defaulted'`; does **not** call `recordDefaultReputation`, does not blacklist the buyer by design, and does not change farm reputation | source-verified |
| Appeal path | `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` requires `prior.blacklistedBuyers.includes(buyer)`; grants on a seeded draw; on grant calls `restoreDefaultReputation` and `clearBuyerDefaultMarkers` | source-verified |
| Readout | `market-channels.ts#get_market_standing` returns persisted `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales` | source-verified |

## Full trace

1. **Standing at settlement.** `getBuyerStanding(next, contract.buyer)` reads state only. Its `priceMultiplier` scales the delivery price; `termsMultiplier` softens/hardens the shortfall adder. A caller cannot pass a score, band or multiplier.
2. **Positive feedback.** A completed forward delivery with no shortfall adds +1/+2 reputation to the buyer via `recordBuyerSale`, which shifts `priceMultiplier` by +0.001/+0.002 — a real but tiny term change.
3. **Default memory, seller side.** A seller shortfall sets the contract `status: 'defaulted'`, persists the `seller_shortfall:<id>` marker and notice, and posts the buyback. This is remembered in contract state; it does not adjust reputation (the farm is the defaulter, and the standing table is used for counterparty pricing).
4. **Default memory, buyer side.** The `buyerDefaults` branch reads `buyer_default:<contractId>` from `programsState.applications`. It applies `BUYER_DEFAULT_HAIRCUT_PCT = 0.5`, blacklists the buyer, lowers `counterpartyStanding` by 25, calls `recordDefaultReputation` (25/30 point hit) and can schedule a collection (currently zero recovery, `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0`). **No tool or engine writer produces that marker**, so the whole branch is dead in the current public loop.
5. **Appeal.** `appeal_contract_default` is reachable only if the buyer is in `blacklistedBuyers`, which only the dead buyer-default branch writes. The only other admissible appeal evidence (`safety_inspection_done:`, force majeure) still fails the blacklist precondition.

## Gate result

**Partially functional (source-verified).** Standing genuinely changes forward terms from persisted state and a completed delivery feeds standing back; but the advertised buyer-default reputation consequence is not reachable, and the seller side has no reputation effect.

## Findings touching this stage

- **FWD-07 (High):** buyer-default branch unreachable — no writer of `buyer_default:<contractId>`, so `BUYER_DEFAULT_HAIRCUT_PCT`, `recordDefaultReputation` (buyer default), buyer blacklisting, collection scheduling and the `appeal_contract_default` path are dead in normal play.
- **FWD-15 (Low, shared):** the readout does not distinguish standing-relevant enabling tools by status.
