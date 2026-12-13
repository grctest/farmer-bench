# Stage 5 - Sale call

Question: call `sell_machine` and `sellMachine` through the dispatcher; is the engine-derived quote authoritative and a caller-supplied price rejected?

## What works

- `sell_machine` is registered in `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:1475-1480`) and dispatches to the handler at 1483+.
- The quote is engine-derived and the handler never reads a caller price: `grossCents = machineSaleQuoteCents(machine, state.clock)`, then `auctionSettlement(grossCents)` applies `AUCTION_COMMISSION_RATE` (3%) and `AUCTION_TRANSPORT_CENTS` (15,000) (`machinery.ts:1512-1517`; `auctionSettlement` at `machinery.ts:2183-2200`).
- Caller price-like keys (`priceCents`, `price`, `rate`, `newPriceCents`, `usedPriceCents`, `relistFeeCents`, `repairQuoteCents`, ...) are in `IGNORED_SELL_MACHINE_PRICE_KEYS` and are echoed in `ignoredArgs` (`machinery.ts:637-652`, `1485-1488`, `1618-1620`).
- Pre-sale gates are real: unknown machine, leased machine (`LEASED_MACHINE` with `terminate_lease`), pledged collateral (`SALE_REQUIRES_LIEN_RELEASE` with `release_lien`), and work-order binding (`MACHINE_IN_USE`).
- The helper `sellMachine` is called with `cashAlreadyPosted: true` after the tool posts the balanced entries, and open auction listings for the machine are closed (`machinery.ts:1588-1591`; `closeMachineAuctionListings`).

## What is broken or missing

- Caller price is ignored and echoed, not rejected with an error (FB-48-02). The engine quote is authoritative, so this is an agent-ergonomics issue rather than a settlement risk.

## Fix

Reject price-like keys with a typed `INVALID_ARGUMENT` (or `IGNORED_ARGUMENT` warning) instead of returning `OK` with a bare echo.
