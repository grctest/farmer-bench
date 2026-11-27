# Stage 4 — Sale

`auctionSale` must resolve a winner and apply commission, shrink and yardage to cash. It does, with one gap: transport mortality is reported but not removed from the herd.

## What works

- `auctionSale` (`src/farmbench/engine/livestock-processing.ts:309`) is called at `src/farmbench/tools/livestock/registry-livestock-depth.ts:373-386` with bids, reserve, fee schedule, fixed shrink and transport payout multiplier.
- Commission comes from `auctionFeeSchedule` (`:332-339` → `livestock-processing.ts:172-192` using `AUCTION_BASE_COMMISSION_BPS`), yardage from the same schedule, and shrink from `AUCTION_SHRINK_PCT = 2.5` (`registry-livestock-depth.ts:62,384`). All reduce `result.netCents`.
- On a sale, the handler removes the sold head and reduces remaining herd `valueCents` proportionally (`:394-417`), posts a balanced `cash`/`livestock_sales` ledger entry for `result.netCents` (`:418-429`) and refreshes `finance.cashCents` (`:435-440`). [[lat.md/events-markets#Markets and prices]]
- `appliedFees` in the result decomposes commission, shrink and yardage for the agent (`:451-456`).

## What is broken or missing for an AI agent

- `transportWelfare` returns `mortalityHead` (`src/farmbench/engine/livestock-welfare.ts#transportWelfare`), but the auction removes exactly `headCount` (`:395`) and records no mortality movement; a poor 30-hour journey can change the payout multiplier but cannot kill an animal at auction.
- `shrinkPct` is fixed at 2.5% (`:62`) regardless of transport conditions; the transport model's own shrink percentage is only echoed, not applied as a separate head or weight loss.
- The auction result carries `counterpartyId: result.buyerId` (`:413`) but no buyer-standing update (stage 8).

## How to fix

- Deduct `transport.mortalityHead` from the herd before computing proceeds (or reject the sale when mortality makes the lot unsaleable), and echo all transport fields plus a welfare finding.
- Reconcile the two shrink signals into one auditable quantity and echo it in the ticket.

## Evidence

- `src/farmbench/engine/livestock-processing.ts:309,172-192`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:332-339,373-386,394-462`; `src/farmbench/engine/livestock-welfare.ts#transportWelfare`; `src/farmbench/engine/ledger.ts#postLedgerEntry`. [[lat.md/livestock-systems#Welfare and husbandry]]
- Probe availability: `--seed 1` blocked by EIO; the fee-to-cash decomposition is source-verified only.
