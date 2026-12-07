# Stages 5–6: default recording and contract settlement

## Stage 5 — Default recording (`recordDefaultReputation`)

**Verdict: partial.**

`recordDefaultReputation(state, counterpartyId, lostCents)` (`reputation.ts:266-278`) calls `adjustReputation` with a hit of 30 (loss > 100,000¢) or 25, with reason `'forward contract defaulted'`. `adjustReputation` increments `defaults` (its reason contains "default") and clamps the score (`:234-252`).

It does **not** blacklist. From a neutral 50, one default → 20–25 = `watch` band (`reputationBand`, `:99-106`); blacklisted needs score < 15 (`:105`). The `blacklistedBuyers` array is untouched by this function.

## Stage 6 — Contract settlement (`settleDueForwardContracts`)

**Verdict: partial.**

`settleDueForwardContracts` (`marketing-contracts.ts:812-1001`) is called at Night from `market-system.ts:435`. For due `deferred_pay` contracts it posts the receivable to cash minus a haircut and, **if the buyer is marked as defaulting**, applies `BUYER_DEFAULT_HAIRCUT_PCT` (0.5), adds the buyer to `blacklistedBuyers`, drops `counterpartyStanding` by 25, files notices and calls `recordDefaultReputation` (`:834-1000`).

The gate is `buyerDefaults = (programsState.applications ?? []).includes(buyerDefaultKey(contract.id))` (`:836-838`). `buyerDefaultKey` (`:151-153`) is only read here and in `clearBuyerDefaultMarkers` (`:301-313`); no code path writes the marker. `lat.md/marketing-channels.md:37` records the same: "no current public workflow writes that marker, so buyer nonpayment is not yet a reachable end-to-end event."

On the separate seller-shortfall path (`:1334-1368`) the code lowers the buyer's standing and calls `recordDefaultReputation` on the buyer with reason `'forward contract defaulted'`, even though the shortfall is the seller's.
