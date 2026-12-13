# Stage 7 - Sale settlement

Question: call the machine sale tool; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.

## What works

- `sell_machine` is registered and dispatches (`src/farmbench/tools/registry/machinery.ts:1475-1483`).
- Quote: `machineSaleQuoteCents(machine, state.clock)` = `realisticResaleValueCents` (condition once, hours/age, haircut); settlement nets 3% commission + 15,000c transport (`machinery.ts:1512-1517`; `auctionSettlement` 2183-2200).
- Caller price-like keys are ignored and echoed (`IGNORED_SELL_MACHINE_PRICE_KEYS`, 637-652; 1485-1488); the handler never reads them.
- Gain/loss vs ledger-capped book is posted, the machine is removed and listings are closed (`machinery.ts:1518-1591`).
- `MACHINE_IN_USE` blocks a machine bound to a live work order (`machinery.ts:1520-1528`).

## What is broken or missing

- Caller price is silently ignored rather than rejected (FB-50-03).

## Fix

See FB-50-03.
