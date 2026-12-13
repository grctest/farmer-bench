# Stage 5 - Default recording

Question: call `recordDefaultReputation`; does a default mutate standing durably?

## Evidence chain

- `recordDefaultReputation` (`src/farmbench/engine/reputation.ts:274-290`) subtracts 25 points (30 above 100,000 cents lost) with reason `forward contract defaulted`, through the bounded `adjustReputation`; the record's `defaults` counter increments on the reason substring (`:270`).
- Seller-side default: `src/farmbench/engine/marketing-contracts.ts:1403-1406` calls it after a forward shortfall, alongside a `counterpartyStanding` hit (`:1380-1396`) and a posted buyback payable.
- Buyer-side default: `marketing-contracts.ts:1018` calls it in `settleDueForwardContracts` when `buyerDefaultKey(contract.id)` is present in `programsState.applications` (`:849-854`).
- **The marker has no writer.** `buyerDefaultKey` (`:151-153`) is read at `:316` (observation), `:856` (settlement) and cleared by `clearBuyerDefaultMarkers` on a granted appeal (`market-channels.ts:365-380`), but nothing writes it. `lat.md/marketing-channels.md` states the same: no current public workflow writes that marker, so buyer nonpayment is not a reachable end-to-end event.

## What works

When reached, a default durably cuts the score and increments the defaults counter; the record is persisted and readable. A seller shortfall really penalizes the farm's standing with the buyer.

## What is broken or missing

- **Buyer default is unreachable.** The deferred-pay branch pays every due receivable; the haircut, blacklist and buyer-default notice can only fire from a marker no tool sets.
- **The buyer-default hit is applied to the farm's reputation with the buyer, not to the buyer.** The graph is "what second parties remember about the farm" (`reputation.ts:1-8`), so `recordDefaultReputation(next, contract.buyer, haircutCents)` lowers the farm's standing with the counterparty that failed to pay, and the same branch adds the buyer to `blacklistedBuyers` (`marketing-contracts.ts:955-970`), which then blocks the farm's forward deliveries to that buyer (`:1099-1112`). The code comment says "the buyer takes a standing hit", which is the opposite of the data model.
- There is no tool to record a buyer default manually (no `record_buyer_default`), so the event cannot be simulated by the agent either.

## Agent impact

An agent cannot observe or trigger a buyer default, and if one were seeded it would penalize the farm and block its own deliveries.

## Fix

- Decide the semantics: if the buyer is the subject, store buyer standing in a buyer-keyed record distinct from the farm's reputation graph (or invert the delta).
- Give the deferred-pay path a real default trigger (a seeded buyer-payment failure with published probability, or a market event) and a public record tool.
- Do not let a buyer's default blacklist the farm from delivering; block only if the farm is the defaulter.
