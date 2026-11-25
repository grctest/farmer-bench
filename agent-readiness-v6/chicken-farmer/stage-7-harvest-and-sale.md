# Stage 7 — Harvest and sale (chicken)

**Stage verdict:** Partially functional.

**Scope:** Collect eggs with egg/dozen conversion; `process_livestock` mints `spent-hens`/`meat-chicken`; compare `send_to_processing` receivables, live `sell`/`auction`, and `sell_product`; all-outlet gate parity and one-time inventory/cash/NAV posting.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified | Multiple outlets. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:479-511` | source-verified | `sell_product`/`send_to_processing` livestock-gated. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gating. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts:794-842` | source-verified | Scheduled pickup removes live head. |
| Engine mutation | `src/farmbench/tools/registry/markets.ts:1133-1137`, `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` | source-verified | Head reduced; value not. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceProcessingNight`) | source-verified | Receivables settle at Night. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState`, `#assertPredationState` | source-verified | Herd/record invariants. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Lot and receivable views. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Cash/receivable postings; NAV includes herd value. |

## Positive path

Egg collection adds dozen-based units to inventory, `sell_product` consumes the lot and posts cash/receivables, and `send_to_processing` books a dated processing receivable settled by `advanceProcessingNight`.

## Negative / guard path

The unified sale gate (`src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`) enforces standstill/quarantine/withdrawal on livestock outlets, but `trade_with_neighbour`-style product paths and scheduled head removal do not consult processed-lot provenance: a head-denominated processed lot scheduled for pickup removes the same head from the live herd again, without reducing `valueCents`. Partial `send_to_processing` also leaves full herd value on the remaining head.

## Findings

- CHK-03 (High): partial processing value corruption — [findings-and-fixes.md](findings-and-fixes.md).
- CHK-04 (High): scheduled double head removal — [findings-and-fixes.md](findings-and-fixes.md).
- CHK-05 (High): mortality/processing leaves zero-head value — [findings-and-fixes.md](findings-and-fixes.md).
