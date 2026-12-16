# Stage 6 - Caller price

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/land-auctions.ts` bid parsing (381-403), result `ignoredArgs` (568, 657).

## What works

- `priceCents`, `purchasePriceCents` and `salePriceCents` are never read as the price; they are collected into `ignoredArgs` and returned on both win and refusal.
- The only caller-controlled number is the bid itself (`bidCentsPerAcre`/`bidCents`/`bid`), which is the legitimate auction input; the reserve and neighbour bids it is compared against are engine-derived.
- For a sale win the parcel's `marketValueCents` is capped at `min(catalog quote, bid + closing)` (`:589-600`), so a bid below the catalog value cannot mint instant NAV.

## What is broken

No defect. The bid is caller-supplied by design; there is no separate "caller price" to reject on an auction.

## Fix

None.
