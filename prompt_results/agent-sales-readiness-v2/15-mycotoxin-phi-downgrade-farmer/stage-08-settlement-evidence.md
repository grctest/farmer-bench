# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Trace

Source-derived:

- Grain downgrade changes the payable price inside cash:
  `market-sale-paths.ts:562` -> `markets.ts:950-979`.
- Residue fines post to the `fines` account and reduce cash
  (`registry-livestock-sales.ts:727-739`; `food-safety.ts:178`).
- Standing is adjusted on delivery misses (`markets-tool-sell-spot.ts:840-860`)
  and residue rejection (`registry-livestock-sales.ts:715-717`).
- NAV reads the same ledger cash balance (`markets.ts:781`).

No 365-day run was executed here, so the one-year realized magnitude is
**not re-probed**. The flows are real because they touch the ledger and standing
the score reads.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Price haircut to cash | market-sale-paths.ts:562; markets.ts:950-979 | source-verified |
| Fine to cash | registry-livestock-sales.ts:727-739 | source-verified |
| Standing | markets-tool-sell-spot.ts:840-860 | source-verified |
| NAV via cash | markets.ts:781 | source-verified |
| Year-long magnitude | - | not re-probed |

## Assessment

Economically real and durable; exact seeded-year P&L not verified.
