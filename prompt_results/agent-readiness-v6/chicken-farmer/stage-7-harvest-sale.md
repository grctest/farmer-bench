# Stage 7 - Harvest and sale

Goal: eggs collected into inventory with unit conversion intact; `process_livestock` mints spent-hen/meat-chicken lots; live sale/auction and `sell_product` settle once with all-outlet gate parity.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:1134`), `sell_product` in `livestockToolEntries`, live sale/auction in `manageLivestock` | source-verified |
| Reachable | pass | `sell_product` is herd-gated but also exposed for processed goods without livestock (`availableToolsForState`, lat.md tool-catalog) | committed-artifact |
| Executed | pass | `sellLivestockProduct` resolves product -> species via `speciesForLivestockProduct`; `spent-hens` maps to `layer`, `meat-chicken` to `broiler` (`src/farmbench/engine/animal-enterprises.ts:148-149`) | source-verified |
| Effective | pass | every live-animal and product outlet funnels through `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts`), with stable gate codes and an enabling tool per refusal | committed-artifact |
| Observable / recoverable | pass | refusal codes cover standstill, control zone, quarantine, withdrawal, traceability, deadstock, certificate, immature batch; `livestockSaleEnablingTool` maps each to a remedy | committed-artifact |
| Settled / durable | pass | sales offset proceeds by removed book value (`livestockSaleBookValueEntries`); processor slots refuse before value is removed (`processorSlotLedgerKey`) | committed-artifact |

## Trace

- Public tools: `sell_product`, `process_livestock`, `send_to_processing`, `manage_livestock action=sell|auction|processor_delivery`.
- Registration: `registry-livestock-sales.ts#sellLivestockProduct`; `animal-care.ts#animalCareToolEntries`.
- Engine mutation: removes head/value once, mints inventory lots, posts cash/receivable.
- Night caller: scheduled pickup settlement in `market-system.ts#settleDueProcessing`.
- Invariants: `removeHeadAndValue` throws unless `valueRemoved + remaining == startingValue`.
- Observation: sale readouts publish withdrawal countdown and lot lineage.
- Ledger/NAV: cash/receivable and inventory; herd value down.

## Findings

None confirmed in source; runtime settlement was not re-probed.
