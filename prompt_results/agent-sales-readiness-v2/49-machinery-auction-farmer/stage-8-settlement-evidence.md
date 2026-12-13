# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (static evidence)

- Auction value flow is wired end-to-end in source: listing -> engine hammer (`auctionRealisedGrossCents`) -> reserve gate (`auctionMeetsReserve`) -> net settlement (`auctionSettlement`) -> balanced ledger (`cash` + gain/loss) -> machine removal -> NAV machinery bucket shrink (`src/farmbench/engine/scoring.ts:814-817`).
- Reserve failure and relist cost are real state changes (`not_sold` status; 7,500c `contractor_expense`/`cash` posting once per listing).
- Dealer/auction paths are standing-neutral by design (`lat.md/machinery-labor.md`: no `dealer` key in `COUNTERPARTY`), so the absence of a reputation move is intended.

## What is not established

- **No runtime probe was authorized** for this batch. No `--seed 1` auction was run, so no observed hammer, cash, NAV or relist-fee delta is claimed. Runtime not re-probed.
- Whether an auction-only strategy is profitable after commission, transport and relist fees is not asserted.

## Fix / next step

When probing is authorized: on `--seed 1`, list one machine with a low reserve, settle, and assert (a) cash rises by `auctionSettlement(gross).netCents`, (b) the machine is gone and the listing is `sold`, (c) a second settle returns `AUCTION_CLOSED`; then repeat with an impossible reserve and assert `not_sold`, no cash, and a 7,500c charge only after `relist_machine_auction`.
