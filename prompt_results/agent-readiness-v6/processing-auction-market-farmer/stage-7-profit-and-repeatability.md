# Stage 7 — Profit and repeatability

## Stage verdict

Not verifiable. Current source posts real cash/receivables and removes scheduled pickups once, but no fixed-seed 365-day outlet-discipline season or second sale cycle was executed; committed artifacts carry no processor-versus-auction band.

## Scope

Determine whether a fixed-seed 365-day outlet-discipline strategy can complete a second sale cycle and reach terminal state; distinguish technical support from economic viability and show how wrong-routing, blocked sales or missed pickups change net cash.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Outlet tools M/A/E; Night collection internal (`src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `markets.ts#marketsToolEntries`). | source-verified |
| Provider schema / fallback / aliases | See stages 2, 3 and 6. | source-verified |
| Dispatcher validation | See stages 2, 3 and 6. | source-verified |
| Handler | Auction/cull/processor/collect handlers all post balanced entries and return specific success/rejection codes. | source-verified |
| Engine mutation | Engine-derived fees, state-derived sale gate, catalog prices, Night receivable settlement. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts:248-256`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses`. | source-verified |
| Persisted state / invariants | Unique ids, bounded usage map, cash/ledger agreement via `assertStateInvariants`. | source-verified |
| Observation | `buildObservation`, `get_processor_queue`, `get_livestock_movements`. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`. | source-verified |

## Positive path

Two cleared cycles route to the better net outlet, both receivables clear on their due Nights, and terminal NAV reflects cash, remaining herds and inventory.

## Negative / guard path

Wrong routing loses fees/spread; blocked sales leave head unsold; missed or deferred pickups leave receivables exposed to `deferredSaleClawbackCents`.

## Citations

`src/farmbench/engine/livestock-processing.ts#auctionSale`, `#processorDeliverySlots`; `src/farmbench/engine/market-system.ts#settleDueProcessing`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#deferredSaleClawbackCents`; `docs/reference/scripted-year-baseline.json` (committed artifact, no outlet band).

## Stage findings

- **PA-05 — Low:** outlet-discipline economics and second-cycle repeatability remain unresolved without a fixed-seed runtime run and published persona band.
