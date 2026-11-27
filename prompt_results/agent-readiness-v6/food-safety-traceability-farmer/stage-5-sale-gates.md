# Stage 5: Sale gates — food-safety traceability farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Parity of `manage_livestock action=sell`, `sell_product`, `send_to_processing`, processor queues, direct/finished-good sales and grain inspection in execution order and settlement.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `sellLivestock`, `sellLivestockProduct`, `marketsToolEntries`, `logisticsToolEntries`, `marketChannelsToolEntries` | source-verified |
| Provider schema / fallback | All sale tools register price/quantity aliases; caller prices echoed in `ignoredArgs` | source-verified |
| Dispatcher validation | Sale-domain gating; `livestockSaleGate` called from `registry-livestock.ts`, `registry-livestock-sales.ts`, `registry-livestock-depth.ts`, `registry/animal-care.ts`, `registry/markets.ts` | source-verified |
| Handler | `engine/livestock-sale-gate.ts#livestockSaleGate` enforces standstill, quarantine, withdrawal and movement-certificate | source-verified |
| Engine mutation | `engine/market-system.ts#applyDeliveryWindowMisses`, `#settleDueProcessing`; `engine/elevator.ts#inspectionDefectReveal` downgrades inspection lots | source-verified |
| Scheduler / Night caller | Due deliveries and processing settle at Night once each | source-verified |
| Persisted state / invariants | Sale removes inventory once; `assertStateInvariants` checks non-negative integer quantities | source-verified |
| Observation / alert | Specific rejection codes with enabling tools from `lotConsumptionBlock` | source-verified |
| Ledger / NAV / scoring | Cash/receivables post once; grade/fine/settlement flow into `scoreFarmRun` | source-verified |

## Positive path

A clean herd with completed withdrawal and certificates passes every outlet; the same gate order applies at `sell_product` and direct channels.

## Negative / guard path

Active withdrawal, quarantine, missing certificate or failed test reject before inventory removal; a common gate prevents outlet shopping.

## Exact source citations

- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, `#finishedGoodSaleBlock`
- `src/farmbench/engine/elevator.ts#inspectionDefectReveal`
- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, `#settleDueProcessing`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-37-3 (Medium):** `finishedGoodSaleBlock` has callers in `community.ts` and `w3-read-tools.ts` but not in every sale outlet (`markets.ts` finished-good path relies on its own checks). The shared gate is therefore not authoritative across all outlets for processed lots.
