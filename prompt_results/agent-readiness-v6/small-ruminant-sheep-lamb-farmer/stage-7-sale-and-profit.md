# Stage 7 - Sale and profit

Wool/lamb products, live culls, auctions, processor delivery and processing must share gates, units and one-time settlement.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `sell_product` (`src/farmbench/tools/registry/markets.ts:838`), `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:1166`), `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1304`), `manage_livestock sell/auction/processor_delivery`. | source-verified |
| Reachable | Pass | Inventory/head, cash, processor capacity and movement gates run in handlers. | source-verified |
| Executed | Pass | `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:401`), `speciesForLivestockProduct` (`:118`), `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:405`). | source-verified |
| Effective | Pass | Shared sale gate applies standstill/quarantine/withdrawal/movement certificate checks; caller prices are ignored by product settlement. | source-verified |
| Observable/recoverable | Pass | Gate returns specific codes and enabling tools; `get_market_standing` exposes buyer state. | source-verified |
| Settled/durable | Pass | Cash vs receivable postings and inventory/head reductions are once-keyed in the sale paths. | source-verified |
| Repeatable/economical | Not re-probed | Source cannot establish a fixed-seed 365-day margin; no runtime probe authorized. | not re-probed |

## Trace

- Public tools/schema: `sell_product`, `process_livestock`, `send_to_processing`, live `manage_livestock` sale actions.
- Registration/availability: markets and livestock groups.
- Handler: `sellLivestockProduct`, `sell_product` handler, processing handler, `send_to_processing` handler.
- Engine mutation: inventory/head write-down, processor lot minting, cash/receivable settlement.
- Scheduler/Night caller: processor pickup and receivables settlement on the Night path (`src/farmbench/engine/market-system.ts:1000`).
- Persisted state/invariants: inventory lots, herd head/value, `assertLivestock` (`src/farmbench/engine/state/invariants-livestock.ts`).
- Observation/alert: sale results, processor queue, `get_herd_status`.
- Ledger/NAV: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`); `scoreFarmRun`/`computeNav` (`src/farmbench/engine/scoring.ts`).
- Source symbol: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level for gate and settlement structure.** Economic viability is **not verifiable** without a fixed-seed run.
