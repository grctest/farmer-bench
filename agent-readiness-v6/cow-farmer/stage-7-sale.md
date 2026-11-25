# Stage 7 — Sale (cow)

**Stage verdict:** Partially functional.

**Scope:** Milk lots via `sell_product`; `process_livestock` for `beef-calf`/`cull-cow`/`graded-carcass`; `send_to_processing`, `manage_livestock sell/auction/processor_delivery`, processor capacity, auction fees/reserves, movement certificates, standstills and one-time cash/receivable posting.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | source-verified | All sale outlets registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:479-511` | source-verified | Livestock domain gate. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/markets.ts:1133-1137` | source-verified | Head reduced, value retained. |
| Engine mutation | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/dairy-operations.ts#milkComponentPricing` | source-verified | Shared gates; quality at settlement. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceProcessingNight`) | source-verified | Receivables settle. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified | Lot/head bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Lot/receivable views. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | One posting per sale. |

## Positive path

Milk and cattle product lots sell through `sell_product` at engine-quoted prices; the unified gate enforces arrival standstill, quarantine, withdrawal and movement certificates across outlets.

## Negative / guard path

Partial `send_to_processing` leaves the remaining herd at full `valueCents` while a receivable is booked, double-counting value in NAV. `updateLivestock` similarly retains value after head loss, so cull/mortality paths overstate herd assets.

## Findings

- COW-03 (High): partial processor value corruption — [findings-and-fixes.md](findings-and-fixes.md).
- COW-04 (Medium): retained value after head loss — [findings-and-fixes.md](findings-and-fixes.md).
