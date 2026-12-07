# Gate 8 — Valued and refused correctly

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]]`, `[[src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity]]`, `[[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]]` |
| Persisted state | lot grade/quality/provenance; truck condition |
| Evidence class | source-verified (helpers) / unverified (all outlets) |

Assessment: elevator receipt prices the persisted lot; truck sale prices persisted
condition. Whether alternate buyers, donation or feed diversion consume the same
quality/provenance gate was not verified.
