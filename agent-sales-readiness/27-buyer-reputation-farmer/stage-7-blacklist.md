# Stage 7 — Blacklist

The persona's decisive check is that a blacklisted buyer disappears from the dispatcher sale tool. The suspected seam is confirmed: `buyerChannelGate` is a honey apiary-standing gate, not a reputation gate, and `recordDefaultReputation` cannot reach it. The real `blacklistedBuyers` array does block new forward contracts, but a blacklisted buyer can still buy through `sell_spot`, `sell_direct` and livestock sales, and a granted appeal restores the gate without restoring the price-driving reputation score.

## What works

- `buyerChannelGate` (`src/farmbench/engine/apiary-quality.ts:527-556`) is a genuine, blocking gate for one product: honey. A `'suspended'` apiary buyer band returns `allowed:false`, `BUYER_SUSPENDED`, zero saleable pounds and a 0.5 price multiplier (`:535-543`); `'preferred'` yields a 1.06 multiplier (`:550`). Its sole production caller is the `sell_product` handler for `honey_extracted` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:466-512`), which refuses the sale outright or returns a capped `saleableLb`. [[lat.md/tool-domains#Tool domains#Bee and apiary actions]]
- The functional blacklist is real for forward contracts: `signForwardContract` rejects `blacklistedBuyers.includes(input.buyer)` with `BUYER_BLACKLISTED` and an `appealTool` hint (`src/farmbench/engine/marketing-contracts.ts:244-256`), and the dispatcher route `sign_marketing_contract` calls it (`src/farmbench/tools/registry/markets.ts:886-889`). Seller-side shortfalls do populate that array (`marketing-contracts.ts:882-886`).
- `get_market_standing` publishes `blacklistedBuyers` and `counterpartyStanding` (`market-channels.ts:184-203`), and `appeal_contract_default` (`:49-179`) charges a 25,000¢ fee, rolls a seeded 35% review, and removes the buyer from the blacklist on success (`:113-117`), posting a balanced ledger entry.

## What is broken or missing for an AI agent

- **`buyerChannelGate` has nothing to do with reputation.** It takes `band?: string` and tests only `'suspended'`/`'preferred'` (`apiary-quality.ts:535,550`); the band comes from `state.apiary[*].buyerStanding.band` (registry-livestock-sales.ts:467-479), a residue/contract-fulfilment seam (`apiary-quality.ts:225-226`). `recordDefaultReputation` writes `state.reputation`, so no default can ever suspend a buyer through this gate. The prompt's suspected dead seam is confirmed. [[lat.md/community-welfare#Counterparty reputation]]
- **The reputation `'blacklisted'` band gates nothing** (only `reputation.ts:48,57`), so a score-driven "blacklist" and the `blacklistedBuyers` array are different concepts with the same word.
- **Blacklist does not remove a buyer from the dispatcher sale tools.** `sell_spot` hardcodes `COUNTERPARTY.elevator` (`markets.ts:201-205`) and never checks `blacklistedBuyers`; `sell_direct` (`market-channels.ts:206+`) and livestock `sell_product` do not check it either — the only `blacklistedBuyers.includes(...)` checks in `src/` are `marketing-contracts.ts:246` (contract signing) and `market-channels.ts:61` (appeal eligibility). A blacklisted buyer remains a fully usable spot/direct counterparty.
- **Appeal does not restore price.** A granted appeal changes `counterpartyStanding` and `blacklistedBuyers` and clears buyer-default markers (`market-channels.ts:109-153`) but never calls `adjustReputation`; the score that feeds `reputationPriceMultiplier` stays docked, so the relationship is not actually restored for pricing.
- **The buyer-side blacklist path is unreachable anyway** (Stage 6): the only production pushes for a *buyer* default sit inside the `if (buyerDefaults)` block, whose marker is never written (`marketing-contracts.ts:563-651`). Seller-shortfall defaults do push it, but that blacklists the buyer for the farm's failure — the inverse of the persona's premise.

## How to fix

1. Introduce one canonical `isBuyerBlacklisted(state, buyerId)` that ORs `reputationBand(getReputationScore(state, buyerId)) === 'blacklisted'` with `extendedSystems.marketSalePaths.blacklistedBuyers.includes(buyerId)`, and call it in `sell_spot`, `sell_direct`, livestock `sell_product` and `signForwardContract`.
2. Route `recordDefaultReputation` through the same helper so recording a default is sufficient to blacklist; retire or clearly rename `buyerChannelGate` to `honeyBuyerChannelGate` so it cannot be mistaken for a reputation gate.
3. On a granted appeal, also call `adjustReputation(state, buyer, +hit, 'default appeal granted')` to restore the price multiplier, and add a seeded dispatcher test that `sell_spot`/`sell_direct` reject a blacklisted buyer and accept them after appeal.

## Evidence

Source-verified: `apiary-quality.ts:225-226,511-556`; `registry-livestock-sales.ts:466-512`; `reputation.ts:48,51-58,164-176`; `marketing-contracts.ts:244-256,563-651,882-886`; `markets.ts:42,160-205,886-889`; `market-channels.ts:59-61,109-153,184-203`; `grep blacklistedBuyers` call sites. Runtime probe unavailable (canonical-JSON failure), see folder README.
