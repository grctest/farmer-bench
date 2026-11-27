# Stage 7: Profit — bin/silo steward farmer

## Stage verdict

Not verifiable (source-only); technical support partial.

## Scope

`sell_spot`, `schedule_delivery`/`haul_load`/`settle_elevator` and direct paths; shrink, drying credit, dockage, inspection, queue cost, inventory removal, cash and NAV across repeated storage cycles.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `markets.ts`, `logistics.ts`, `market-channels.ts` sale tools | source-verified |
| Dispatcher validation | Caller prices ignored/echoed; `haul_load` requires same-day booking | source-verified |
| Engine mutation | `elevator.ts#inspectionDefectReveal`, `#elevatorMoistureDisposition`, `market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Scheduler / Night caller | `market-system.ts#applyDeliveryWindowMisses`, `#settleDueProcessing` settle due items once | source-verified |
| Persisted state / invariants | Inventory removed once; `assertStateInvariants` | source-verified |
| Observation / alert | Grade/dockage disclosed before settlement through status reads | source-verified |
| Ledger / NAV / scoring | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun` | source-verified |

## Positive path (source-derived, not probed)

Conditioned grain retains grade and avoids shrink, so sale cash and NAV exceed a neglected control.

## Negative / guard path (source-derived)

Heating, failed structures and mixing dockage degrade grade; H-42-1 lets a caller distort fan cost, weakening the economic comparison.

## Exact source citations

- `src/farmbench/engine/elevator.ts#inspectionDefectReveal`, `#elevatorMoistureDisposition`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, `#settleDueProcessing`
- `docs/reference/scripted-year-baseline.json` — **committed-artifact**, scripted driver only

## Evidence labels

**source-verified** and **committed-artifact**; no **runtime-probed** result. Economics **not verifiable**.

## Stage-specific findings

- **E-42-1 (economic, not verifiable):** no seed/ruleset/opening scenario executed; persona profitability and storage-conditioning counterfactual remain unmeasured.
