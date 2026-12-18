# Stage 8 — Settlement and evidence over a season

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Where the value lands (measured)

| Channel | Auction result | Evidence |
|---|---|---|
| Cash | **Real, immediate.** Proceeds debit `cash`; `finance.cashCents` is recomputed from the posted ledger (`accountBalanceCents(ledger,'cash')`). | Seed-1 probe: 10,000,000 → 10,000,353 (+353) for one head. |
| Receivables | **None by design.** Auction passes `proceedsAccountId:'cash'` (`registry-livestock-depth.ts:459-462`); the processor path uses `receivables`. | Source-verified. |
| NAV | **Real, once.** Net proceeds against removed book value posts the margin to `livestock_sales` or the shortfall to `losses`; NAV moved exactly −447 = 353 − 800. | Seed-1 `computeNav` before/after probe. |
| Book value / head | **Real.** `removeHeadAndValue` removes one head and 800c (`60→59`, `48,000→47,200`). | Seed-1 probe. |
| Buyer standing | **Never moves.** Reputation map and `marketSalePaths` identical before/after; no notice. The auction also reads the raw `counterpartyStanding['livestock_buyer']` seam (default 70) instead of `getBuyerStanding`, and its winners are synthetic `buyer-a/b/c` ids. | Seed-1 probe + `livestock-processing.ts:466-478`. |
| Unsold loss | **Nothing.** See [06-reserve-failure.md](06-reserve-failure.md). | Source + pure-function probe. |

So on a *sold* lot the mechanic is real, not cosmetic. On a *passed-in* lot there is no mechanic at all.

## The 365-day evidence question

A full 365-day fixed-seed year exercising this auction was **not executed**: the operator forbids
running the test suite / long benchmark runs for compute reasons, and a season-length dispatcher probe
would be exactly that class of run. What can be said from committed code and artifacts:

- The persona lens registered for this prompt is a proxy, not an auction settlement:
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`herdLens('43-live-animal-auction-farmer',
  'herd value + health', HEALTHY, WEAK, ['auction-ready','unfit'])`, line ~1405). It prices herd value
  and health between two arms; it never calls `manage_livestock action=auction`.
- The scripted sales-mechanic scenario named `livestock_cull_auction`
  (`src/farmbench/runner/scripted.ts#SALES_MECHANIC_SCENARIOS`, definition at line 833) calls
  `cull_livestock`, not the auction action.
- Unit coverage exists for the pieces: `tests/unit/engine/livestock-depth-e.test.ts` exercises
  `auctionSale` including a fabricated below-reserve case, `tests/unit/engine/p0-livestock-integrity.test.ts`
  pins the tool's ignored `bidSpreadFraction`, and `tests/unit/v6-livestock-sales.test.ts` covers
  `auctionBidsForState` spreads. No test can drive the tool into `AUCTION_UNSOLD`, because the tool's
  reserve can never fail.
- There is no observation row, notice, deadline, or report that would carry an auction pass-in or a
  moving auction buyer standing into a season record.

## Verdict

**Mixed, weighted to not-ready.** Sold settlement is real and auditable in cash, book value and NAV.
Nothing records the unsold side, and buyer standing is inert, so a season of auction activity would
show up only as a sequence of cash postings and book-value losses with no reputation or pass-in
history. The full-year loop is not proven by any automated path.

## Fix

- Add a scripted scenario that drives `manage_livestock action=auction` (reserve-met and pass-in) and
  a persona lens that prices `auctionSale` net plus pass-in loss, so a year-level artifact can show it.
- Record buyer standing on every auction outcome (sale and pass-in) and expose it in
  `SalesObservation` so a season report can reconcile it.
- Include `reserveCentsPerHead`, `bids`, and the pass-in marker in the tool result so a replay can
  attribute the NAV move to the auction rather than to a bare ledger memo.
