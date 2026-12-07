# Stages 3-4 - Reserve gate and settlement

## Stage 3 - Reserve gate
`auctionMeetsReserve`: does a failed reserve actually block settlement?

| Gate | Evidence | Class |
|---|---|---|
| Reserve check exists | `auctionMeetsReserve(grossCents, reservePriceCents)` returns `gross >= reserve` (`machinery.ts:1881-1895`) | source-verified |
| Live caller | `auctionHammerWithReserve` sets `reserveMet` (`machinery.ts:1901-1918`) | source-verified |
| Settle consumes it | `machinery-auction.ts:215-232` computes `hammer` then branches on `!hammer.reserveMet` | source-verified |
| Failure blocks cash | failure path only rewrites the listing to `not_sold` (`machinery-auction.ts:233-257`); no ledger entry | source-verified |
| Reserve is gross, not net | reserve compared to `realised.grossCents` before `auctionSettlement` commission/transport (`machinery.ts:1894`, `machinery-auction.ts:260`) | source-verified |

**Result: functional**, but the reserve semantics are a friction point: a
reserve equal to the hammer passes while net proceeds are lower by the 3%
commission plus 15,000c transport (see MA-3).

## Stage 4 - Settlement
`auctionSettlement`: is the hammer posted to cash and the machine removed?

| Gate | Evidence | Class |
|---|---|---|
| Settlement math | `auctionSettlement(gross)` = gross − 3% − transport, floored at 0 (`machinery.ts:1973-1992`) | source-verified |
| Called by settle | `const settlement = auctionSettlement(realised.grossCents)` (`machinery-auction.ts:260`) | source-verified |
| Cash posted | `cash` debit `proceeds` (`machinery-auction.ts:268-277`) | source-verified |
| Asset/income balanced | `equipment` credit book value, `other_income` gain, `equipment_disposal_loss` loss (`:278-305`) | source-verified |
| Machine removed | `machinery.machines.filter(...)` (`machinery-auction.ts:325-329`) | source-verified |
| Listing marked sold | `machinery-auction.ts:317-321` | source-verified |
| Idempotent | a second settle on `sold` returns `AUCTION_CLOSED` (`machinery-auction.ts:143-149`) | source-verified |
| Work-order guard | `MACHINE_IN_USE` at list (`:55`), settle (`:170`) and relist (`:405`) | source-verified |

**Result: fully functional.** The same hammer cannot settle twice; the second
call is rejected without posting.

## Trace summary
- Reserve gate: `auctionMeetsReserve` → `auctionHammerWithReserve` → `settle_machine_auction`.
- Settlement: `auctionSettlement` → `applyEffects` post → machine removal.
- Ledger accounts: `cash`, `equipment`, `other_income`, `equipment_disposal_loss`.
- Runtime: **not re-probed**.
