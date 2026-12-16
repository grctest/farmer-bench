# Stage 5 - Shortfall

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `specialty-contracts.ts#specialtyShortfallCents` (1096), `markets-specialty.ts` payable path (`:1394-1410`), `contractSettlementCents` (202).

## What works

- Shortfall units are `max(0, contract.committedQuantity - quantity)` from the signed contract, and the penalty is `round(units × programme shortfall rate)` (15 c/bunch for the florist), never a caller discount.
- The penalty reduces payable cash: `ipPayableCents = max(0, ipBase - oversupplyDiscount - shortfallPenalty)` before the posting, so a short delivery is a real cash haircut rather than a warning.
- Unknown programmes charge nothing instead of inventing a rate.

## What is broken

- A shortfall is only priced when a contract id is supplied and the contract has `committedQuantity`; a delivery without a contract has no shortfall.
- The shortfall is charged but the contract's remaining commitment is not decremented or tracked per delivery in the result beyond the settled lot id list, so repeated partial deliveries each reprice against the original committed quantity (they can over-charge across deliveries or each pay a premium).
- Slot lateness (stage 4) is not part of the shortfall.

## Fix

Track delivered quantity per contract and charge the shortfall once against the remaining commitment at the contract's end; add a late-slot term.
