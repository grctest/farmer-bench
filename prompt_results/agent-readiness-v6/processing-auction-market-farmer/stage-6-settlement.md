# Stage 6 - Settlement

Do auction/cull cash, processor receivables and `process_livestock` inventory lots settle once through `sell_product`, with fees posted once, pickups cleared once, cash matching the ledger, and NAV without double counting?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `sell_product`, finance reads |
| Reachable | Pass | sale gate + lot hold checked |
| Executed | Pass | `settleDueProcessing`, ledger posting |
| Effective | Pass | inventory/value/head move together |
| Observable/recoverable | Pass | pickup outcomes visible |
| Settled/durable | Pass | scheduled item removed once |
| Repeatable | Pass | second sale cycle possible |

## Trace

- **Tool/schema:** `sell_product`, `process_livestock`, `get_processor_queue`, finance reports.
- **Registration/availability:** `registry-livestock-sales.ts#sellLivestockProduct`; markets registry.
- **Handler:** product sale and processor pickup.
- **Engine mutation:** inventory lot consumption (`processedLotProvenance`, `weanedPremiumCentsFromLot`), `postLedgerEntry`, receivable removal.
- **Scheduler/Night caller:** `market-system.ts#settleDueProcessing` (`:437`, `:1004`).
- **Persisted state/invariants:** inventory lots, scheduled items, ledger.
- **Observation/alert:** queue and cash-flow observation.
- **Ledger/NAV:** `src/farmbench/engine/scoring.ts#scoreFarmRun`; `zone-observability.ts#livestockNavValueCents`.
- **Source symbols:** `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `#processedLotProvenance`, `#headAlreadyRemovedFromLot`; `src/farmbench/engine/market-system.ts#settleDueProcessing`; `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Evidence class:** source-verified.

## Assessment

Functional. `settleDueProcessing` has a live Night caller and is keyed so each scheduled receivable clears once; `removeHeadAndValue` enforces value conservation; lots carry provenance so a finished good cannot remove the same head twice. No double-counting bucket was found.
