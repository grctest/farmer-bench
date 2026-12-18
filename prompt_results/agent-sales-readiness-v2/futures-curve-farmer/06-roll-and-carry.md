# Stage 6 - Roll and carry

**Stage question:** can the agent roll from a near to a deferred contract and
realize a different price?

## Design intent (docs)

`lat.md/events-markets.md#Contracts and futures`: deferred quotes accrue 0.6
bps/day; the nightly mark uses the same term-structure quote as entry; the
quote equals spot on expiry day. A carry position is therefore a position whose
mark converges to spot over the hold.

## Evidence (source-verified)

`src/farmbench/tools/registry/advanced-systems.ts#rollFuturesTool` (order 122.7,
markets, phase `*`):

1. resolves the position by `positionId`/`position`;
2. requires `deliveryDay` 1..365 and derives `expiryYearIndex`;
3. prices the near leg with `futuresMarkPriceCents` (`exitPriceCents`) and the
   deferred leg with `futuresQuoteCents` (`entryPriceCents`);
4. realizes `pnlCents` on the near leg through
   `futuresSettlementEntries` + `postLedgerEntry`, posts the new 8% margin, and
   charges one exchange fee (`:roll`);
5. replaces the position with a rolled one (new expiry, entry, margin; marks
   and margin-call fields dropped) and reports `spreadCents`.

`futuresQuoteCents` and `futuresMarkPriceCents` share one formula, so the near
leg's exit and the deferred leg's entry are both engine quotes at the same
instant. A short deferred position earns the carry as its mark decays toward
spot; a long pays it.

## What works

- The roll exists and is a real state mutation with balanced postings.
- Carry is a real, deterministic term premium: entry includes
  `(1 + carry)` for the days to expiry and the expiry mark excludes it, so a
  held position's P&L contains the carry (positive for shorts, negative for
  longs) plus the spot move.

## What is broken or missing

- **FC-04:** `spreadCents` is sign-inverted. For a long rolling up the curve it
  reports a positive "captured spread" although the new long starts with an
  equal, negative carry; for a short it reports negative although the higher
  deferred entry is favorable. Only one fee side posts, and rolling to the
  same or an earlier delivery day is accepted despite the "later delivery"
  description.
- **FC-02:** a margin call is never cleared by a favorable mark, so a carried
  position that dips and recovers can be liquidated on the stale deadline.
- **FC-12:** no committed seed-1 artifact demonstrates a carry position held
  across days; the only scripted futures scenario opens and closes same-day.
- **FC-06:** the curve readout does not report the contract year, which makes
  comparing near and deferred across a year boundary ambiguous.

## Fixes

1. Correct the spread sign (or rename it), post both roll fee sides, and
   require a different, later delivery day (FC-04).
2. Clear margin calls on recovery (FC-02).
3. Add a held-carry seed-1 artifact (FC-12).
