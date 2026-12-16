# Stage 4 - Sale gates

Goal: `livestockSaleGate` enforces withdrawal, movement certificate and standstill at the finishing outlet, and `sellLivestockProduct` posts one state-derived cash amount.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `sell_product`, `process_livestock`, live sale/auction | committed-artifact |
| Reachable | pass | feedlot herd + product |
| Executed | pass | `livestockSaleGate` runs before pickup/inventory/cash | committed-artifact |
| Effective | pass | `procedureAdjustedSaleCents` prices clean procedure history through the same seam; caller grade/price ignored | committed-artifact |
| Observable / recoverable | pass | `LIVESTOCK_SALE_GATE_CODES` and `livestockSaleEnablingTool` for every refusal | committed-artifact |
| Settled / durable | pass | `removeHeadAndValue` caps write-down at book value and asserts conservation | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#procedureAdjustedSaleCents`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.

## Findings

None confirmed in source.
