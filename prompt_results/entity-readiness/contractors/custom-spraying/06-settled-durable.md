# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Cost posts once | one locked cost per booking at settlement (`coop-system.ts:979+`) | source-verified |
| Inventory only moves on real effects | booked window only: immediate use is refused with `ENABLING_TOOL_REQUIRED` unless `productId` and a positive `rateLPerAcre` are supplied; a booked window locks crew capacity and waits for `spray_field` (`hire-contractor.ts:264-268`, `:814`) | source-verified |
| Invariants validate bookings | scheduled contractor booking checks in `assertStateInvariants` | source-verified |

## Trace

- Ledger: `postLedgerEntry` via settlement
- Symbols: `settleDueContractorBookings`
- Class: source-verified

## Assessment

Pass: one cost, one settlement, and no minted revenue.
