# Stage 5 — Relist cost

Question: `AUCTION_RELIST_COST_CENTS`: is the fee charged on a failed reserve, and
is the relist tool reachable?

## Verdict

**Pass.** The 7,500c failed-sale fee is charged once at the failed settlement, the
relist tool is registered and reachable, and relisting charges nothing further.
Two caveats: the relist does not itself advance the sale day, and the observation
slice would report a static 7,500c even after the fee is paid (if it were not
pruned).

## Source trace

- `src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS = 7_500`.
- Live callers: `src/farmbench/engine/quote.ts#equipmentDealerQuote` returns
  `relistFeeCents: AUCTION_RELIST_COST_CENTS`; the settle handler reads
  `dealerQuote.relistFeeCents ?? AUCTION_RELIST_COST_CENTS`;
  `src/farmbench/engine/observe-views.ts` publishes it in the auction row;
  `src/farmbench/tools/registry/machinery-auction.ts` description/implementation.
- Failed reserve (`settle_machine_auction`): `feeOnceKey =
  'auction-failed-fee:' + listingId`; posts a balanced
  `contractor_expense` debit / `cash` credit; stamps `relistCostCents`; the
  listing moves to `not_sold`; emits `MACHINE_AUCTION_UNSOLD` with
  `enablingTool: 'relist_machine_auction'`.
- `relist_machine_auction`: only accepts a `not_sold` listing, replaces an optional
  reserve, sets status `relisted`, returns `relistFeeCents: 0`; it does not touch
  cash or the ledger.
- Second failure after relist: `feeAlreadyPaid = (listing.relistCostCents ?? 0) > 0`
  → fee is 0 (documented "once per listing" behaviour).

## Runtime probe (`--seed 1`)

- Failed reserve on `MA-planter_8row-0`: cash **−7,500c**, `relistFeeCents: 7500`,
  `relistCostCents: 7500`, `feeOnceKey:
  'auction-failed-fee:MA-planter_8row-0'`, listing `not_sold`.
- `relist_machine_auction {listingId, reservePriceCents: 0}`: `OK`, status
  `relisted`, **`relistFeeCents: 0`**, cash delta **0**, reserve updated to 0.
- `settle_machine_auction` after the relist: `OK`, `sold: true`, proceeds 698,605c;
  total cash for the sequence was `10,000,000 − 7,500 + 698,605 = 10,691,105c`.

Probe of the same-day relist trap: relisting and settling again on the same day
reproduces the same day-keyed hammer (gross 735,675, noise −0.0191). Advancing one
day (`end_phase` ×3 + `end_day`) and settling gives a fresh draw (gross 688,650,
noise −0.0818). So "relist to try another sale day" only works if the agent also
advances the clock; a same-day relist is a guaranteed repeat.

## Caveat in observation

`observe-views.ts` hard-codes `relistCostCents: AUCTION_RELIST_COST_CENTS` in the
auction row regardless of the listing's accumulated `relistCostCents` (0 before a
failure, 7,500 after). This is currently masked because the slice is pruned (stage
1); it will need fixing alongside the slice fix.

## Fixes

1. In `src/farmbench/engine/observe-views.ts`, use
   `listing.relistCostCents ?? 0` for the row instead of the constant, and include
   `relistCostCents` in the settlement payload for symmetry.
2. Optionally stamp `relistedForDay` on `relist_machine_auction` and make
   `settle_machine_auction` refuse (or warn) until the next calendar day so the
   tool's "another sale day" promise is enforced.

