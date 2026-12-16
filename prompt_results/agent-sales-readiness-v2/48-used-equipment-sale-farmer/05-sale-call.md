# Stage 5 — Sale call

Question: call `sell_machine` and `sellMachine` through the dispatcher; confirm the engine-derived
quote is authoritative and a caller-supplied price is rejected.

## What works

- **source-verified** `sell_machine` is a registered machinery tool (`src/farmbench/tools/registry/machinery.ts:1468`).
- **source-verified** Caller price labels are collected from `IGNORED_SELL_MACHINE_PRICE_KEYS` (`priceCents`, `price`, `rateBps`, `newPriceCents`, `usedPriceCents`, `relistFeeCents`, `repairQuoteCents`, ...) and echoed as `ignoredArgs` (`:627-638`, `:1476-1480`); none enters the quote.
- **source-verified** The proceeds are `auctionSettlement(machineSaleQuoteCents(machine, clock)).netCents` (`:1530-1535`), i.e. engine gross minus 3% commission and flat transport.
- **source-verified** `sellMachine` (`equipment-acquisition.ts:78-99`) is called once with those proceeds and `cashAlreadyPosted: true`; it removes the machine and, because cash was posted by the effect, does not add cash again.

## What is missing for an agent

- **source-verified** `sellMachine` itself takes `proceedsCents` and `cashAlreadyPosted` as caller arguments: the engine boundary trusts its caller for both the amount and whether cash was posted. Today the only caller is the tool with the engine quote (`machinery.ts:1588`), but a future caller could mint cash by passing a large proceeds value with `cashAlreadyPosted: false`.

Fix: move the quote and cash posting inside `sellMachine` (derive gross from the machine and the clock) so the helper cannot be misused.
