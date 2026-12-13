# Stage 4 - Sale

Does `auctionSale` resolve a winner and apply commission, shrink and yardage to
cash?

## What works

- `auctionSale` (`src/farmbench/engine/livestock-processing.ts:677-760`) is
  called by the live auction action (`registry-livestock-depth.ts:423-430`).
- It validates head, reserve, commission, shrink, transport and yardage
  (`livestock-processing.ts:678-712`), returns `NO_BIDS` or `RESERVE_NOT_MET`
  without a settlement (`:713-741`), and otherwise settles the winning bid
  through `cullSettlementCents` (`:742-758`).
- `cullSettlementCents` (`:595-643`) computes commission
  `gross * bps / 10000`, yardage `perHead * head`, shrink
  `gross * shrinkPct / 100`, and nets
  `(gross - fee - shrink) * payoutMultiplier`. Every component is reported.
- The tool posts `result.netCents` to cash (`registry-livestock-depth.ts:461-480`)
  and reports `appliedFees` (`:490-497`).

## What is broken or missing

- **No unsold cost is settled** (see `06-reserve-failure.md`): a failed auction posts no yardage, commission or transport loss.
- **Transport lowers proceeds but is never charged.** `transport.payoutMultiplier`
  multiplies net proceeds (`registry-livestock-depth.ts:429`), so poor
  transport is a discount, not a freight cost; a `careful` haul does not cost more.
- **Shrink is a pure deduction with no weight evidence.** `AUCTION_SHRINK_PCT`
  is a private literal 2.5 (`registry-livestock-depth.ts:88`, applied `:429`),
  not derived from hours, distance or species.
- **The ledger can carry a zero-cash sale.** If `netCents` is 0 (very high fees
  or transport multiplier 0), the entry posts zero to cash and the animal is
  still removed; there is no minimum-proceeds guard.

## How to fix

1. Settle unsold fees and record the loss.
2. Charge transport as a real cost (or derive the multiplier from a freight table).
3. Derive shrink from species, hours and distance; publish it.
4. Refuse a sale whose net proceeds are not positive (or require an explicit
   `acceptZeroProceeds` flag).
