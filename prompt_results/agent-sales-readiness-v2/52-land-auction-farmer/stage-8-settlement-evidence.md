# Stage 8 — Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Source chain

- Rent win: cash / `accounts_payable` posting and the new lease/parcel/field
  (`registry/land-auctions.ts` lines ~590–700).
- Sale win: cash debit, `land` ledger debit, `marketValueCents` mark
  (lines ~714–830).
- Night sweep: `closeExpiredLandAuctions` closes lots that were recorded in
  `state.landAuctions.lots` (only lots the agent has bid on)
  (`src/farmbench/engine/financial-lifecycle.ts` line 338).
- No reputation / buyer-standing write exists on the auction path
  (`registry/land-auctions.ts` imports only `landlordReputationKey`; it never
  calls `adjustReputation`).

## Runtime evidence (seed 1)

Probes: `probes/probe-clearing-settlement.seed1.ts`,
`probes/probe-postwin.seed1.ts`.

| Evidence | Result |
|---|---|
| Rent win cash delta | −2,160,000 (first installment), ledger `rent` = 2,160,000 |
| Rent win NAV delta | −2,677,333 (cash −2,160,000, `environmentalQuality` −517,333); no `land` NAV because tenure is leased |
| Rent win parcel/field/lease state | parcel `leased` with `annualRentCents 4,320,000`; field `F-002`; `LEASE-1` `source: "auction"` |
| Cash-starved rent win | cash 1,000,000 → 0, `accounts_payable` 1,160,000 (real receivable/obligation posting) |
| Post-win persistence (3 days) | lease, field and `rent` balance persist; first installment charged once; lot stays `won` |
| Sale win cash delta | −7,102,301 (price 6,963,040 + closing 139,261); `land` NAV +6,426,000 |
| Sale win NAV delta | −798,248 (`land` +6,426,000, `environmentalQuality` −121,947, cash −7,102,301) |
| Buyer standing / reputation | unchanged (no code path writes it) |
| Repeat bid after win | `AUCTION_CLOSED` |
| Full 365-day season | **not run** — see blocker below |

## What works

- The auction value flow is real, not cosmetic: cash, the double-entry ledger
  (`rent`, `land`, `accounts_payable`), the lease/parcel/field state and the
  NAV breakdown all move and persist.
- The first installment is posted exactly once and persisted across ticks.
- A sale win cannot mint NAV: the book mark is capped at cash paid.

## What is broken or missing for an AI agent

- **Gap — no 365-day evidence.** The seeded tick loop is slow in this container
  (~0.4 s/tick; a 100-tick loop exceeded 40 s, so a 1,460-tick year would run
  well past the "couple of minutes" probe budget). The recorded evidence is a
  3-day persistence loop around the win. Whether the day-1/day-215 installments
  and the year-2 renewal actually settle across a full year is therefore
  unverified here.
- **Medium — catalog lots are never closed or re-armed without a bid.**
  `closeExpiredLandAuctions` iterates `state.landAuctions.lots`, which has no
  entry for a catalog lot the agent never bid on, so the
  `LAND_AUCTION_CLOSED` notice / `closed` status never fires for unreserved
  catalog lots. The read tool reports `AUCTION_CLOSED` from the day window
  alone, and the same catalog lot is biddable again at day 120–135 / 250–265
  in the next year because `auctionWindowCode` compares only `clock.day`.
- **Medium — the sale-lot win is a guaranteed NAV loss at the competitive
  price.** The top neighbour bid is 6,963,037 against a 6,426,000 catalog mark,
  so the winning bid (6,963,040) plus closing (139,261) leaves NAV ~676k lower
  than the day before. The observation does not show the book value next to
  the win price.
- **Low — no buyer standing or landlord reputation effect.** Land auctions do
  not move `state.reputation`, unlike other marketing paths; the lease is
  created without a `landlordId`.
- **Low — the unpaid second installment is not in `leaseRentLiability`** in the
  NAV breakdown after the win (0 both before and after, despite 2,160,000 due
  on day 215).

## How to fix

- Add a fast headless year harness (e.g. `scripts/bench/tick-bench.ts --year
  --seed 1 --only-land-auction`) or shorten the probe path so a seeded
  365-day loop can be executed inside the audit budget; until then treat the
  annual path as unverified.
- Add the catalog lots to the persisted auction state on first day or compute
  closed-lot notices from the catalog/window, and stamp an `auctionYearIndex`
  on each lot so the same catalog lot cannot silently reappear next year.
- Surface the catalog book mark on the listing next to the neighbour bid /
  `winAtCentsPerAcre` so the agent can see the sale-lot loss before bidding.
- Optionally apply a small `adjustReputation` effect for a won/lost auction so
  buyer/landlord standing has a consequence.

