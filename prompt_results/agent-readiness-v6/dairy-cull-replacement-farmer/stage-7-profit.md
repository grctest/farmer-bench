# Stage 7 — Profit

## Stage verdict

Not verifiable. Buy, cull, auction, processor and product paths post real cash/receivables in current source, but no fixed-seed 365-day turnover run was executed and committed artifacts carry no replacement-ladder band.

## Scope

Compare disciplined, overholding, overpaying and gate-blocked turnover through milk, cull receipts, replacement cost, inventory/receivables, cash and NAV.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Buy/cull/sale tools M/A/E (`TOOL_REGISTRY` livestock and markets domain entries). | source-verified |
| Provider schema / fallback / aliases | See stages 3 and 5. | source-verified |
| Dispatcher validation | See stages 3 and 5. | source-verified |
| Handler | `buyLivestock`, cull/auction/processor handlers post once per accepted action. | source-verified |
| Engine mutation | Engine-derived cull value, catalog purchase price, auction fees/spreads, processor capacity and Night receivable settlement. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts:248-256`, `src/farmbench/engine/labor-system.ts#runNightDomainPasses`. | source-verified |
| Persisted state / invariants | Unique herd/lot/scheduled ids, cash/ledger agreement through `assertStateInvariants`. | source-verified |
| Observation | `buildObservation`, `get_herd_status`, `get_processor_queue`. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`. | source-verified |

## Positive path

A disciplined season culls late/low-value cows, buys honest replacements after standstill, routes to the best net outlet and ends with higher productive-head NAV.

## Negative / guard path

Overpaying or overholding reduces cash/NAV; gate-blocked sales leave head unsold and stall time unproductive.

## Citations

`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `#sellLivestockProduct`; `src/farmbench/engine/livestock-processing.ts#auctionSale`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json` (committed artifact, no turnover band).

## Stage findings

- **DC-05 — Low:** persona turnover economics remain unresolved without a fixed-seed counterfactual and published band.
