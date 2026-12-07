# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Trace

Source-derived:

- Grade haircut is inside the payable price: `market-sale-paths.ts:562`.
- Cash is posted by `sellSpotLot` (`markets.ts:950-979`), and NAV reads the same
  ledger cash (`markets.ts:781`).
- Contract malting premium is added to the contract price
  (`markets-specialty.ts:1524`), which settles through the contract path.
- Buyer standing moves on delivery misses (`markets-tool-sell-spot.ts:840-860`).

No 365-day run was executed, so the one-year realized delta is **not re-probed**.
The quality value does reach the ledger, so the mechanic is not cosmetic.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Haircut to cash | market-sale-paths.ts:562; markets.ts:950-979 | source-verified |
| Malting premium on contract | markets-specialty.ts:1524 | source-verified |
| NAV via cash | markets.ts:781 | source-verified |
| Year-long magnitude | - | not re-probed |

## Assessment

Economically real; exact seeded-year P&L not verified.
