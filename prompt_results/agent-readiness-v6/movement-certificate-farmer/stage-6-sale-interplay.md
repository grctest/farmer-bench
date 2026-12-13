# Stage 6 - Sale interplay

Do `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product` share certificate, standstill, quarantine, withdrawal and deadstock gates with named recovery tools?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Outlet | Gate | Certificate | Standstill/quarantine | Withdrawal | Deadstock | Recovery tool |
| --- | --- | --- | --- | --- | --- | --- |
| `cull_livestock`, `process_livestock` | `liveHeadSaleGateBlock` -> `livestockSaleGate` | `CERTIFICATE_REQUIRED` (`certificateForHerd`) | `STANDSTILL_BLOCK`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK` | `WITHDRAWAL_*` | `DEADSTOCK_NOT_SALEABLE` | `enablingTool` from `livestockSaleEnablingTool` |
| `send_to_processing` | `livestockSaleGate` | same | same | same | same | gate data |
| `auction`, `processor_delivery`, `sell` | `livestockSaleGate` | same | same | same | same | gate data |
| `sell_product` | `livestockSaleGate`/`saleGateForHerd` + lot/residue blocks | same | same | same | same | `enablingTool` |

Exact symbols: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`, `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-movements.ts#certificateForHerd`, `src/farmbench/engine/livestock-reportable.ts#orderStandstill`.

## Assessment

All-outlet parity is source-verified: each live outlet calls the same gate before mutating state, and rejections return the pre-mutation state. The one misleading recovery hint is `DEADSTOCK_NOT_SALEABLE -> manage_livestock action:depopulate` (documented as F3 in the processing-auction audit and F2 in the dead-stock audit). No new finding.
