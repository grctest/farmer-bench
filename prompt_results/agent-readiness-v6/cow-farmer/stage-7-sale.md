# Stage 7 - Sale

Goal: milk lots via `sell_product`; `process_livestock` for beef-calf/cull-cow/graded carcass; `send_to_processing`, live sale/auction/processor delivery; all outlets share gates and post once.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_product`, `process_livestock` (`animal-care.ts:1134`), `send_to_processing` in `marketsToolEntries`, live sale/auction in `manageLivestock` | source-verified (process entry) |
| Reachable | pass | `sell_product` exposed for processed goods even without livestock; `send_to_processing` accepts optional `herdId` when several herds share a species | committed-artifact |
| Executed | pass | `speciesForLivestockProduct` resolves the herd species that prices welfare; `NON_ANIMAL_LIVESTOCK_PRODUCTS` exempts honey | committed-artifact |
| Effective | pass | processor-channel sale removes live head only when the sold product matches the species cull product; `livestockSaleGate` runs before pickup/inventory/cash | committed-artifact |
| Observable / recoverable | pass | gate codes plus `livestockSaleEnablingTool`; auction reserve/shrink engine-owned, caller values echoed ignored | committed-artifact |
| Settled / durable | pass | `removeHeadAndValue` asserts `valueRemoved + remaining == startingValue`; `processorSlotLedgerKey` refuses over-capacity before removal | committed-artifact |

## Trace

- Tools: `sell_product`, `process_livestock`, `send_to_processing`, `manage_livestock sell/auction/processor_delivery`.
- Owner symbols: `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#speciesForLivestockProduct`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#cullSettlementCents`.
- Night caller: `settleDueProcessing` pickup.
- Invariants: head/value conservation, slot ledger.
- Ledger/NAV: cash or receivable, inventory, herd value down.

## Findings

None confirmed in source; runtime settlement not re-probed.
