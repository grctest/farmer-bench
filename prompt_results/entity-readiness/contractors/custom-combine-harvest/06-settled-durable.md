# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Cost posts once | one locked cost per booking at settlement (`coop-system.ts:979+`) | source-verified |
| Inventory only moves on real effects | real harvest: needs a mature stand and completes through a synthetic `WO-CONTRACTOR-HARVEST` into `applyCropWorkOrderCompletion` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:841-979`) | source-verified |
| Invariants validate bookings | scheduled contractor booking checks in `assertStateInvariants` | source-verified |

## Trace

- Ledger: `postLedgerEntry` via settlement
- Symbols: `settleDueContractorBookings`
- Class: source-verified

## Assessment

Pass: one cost, one settlement, and no minted revenue.
