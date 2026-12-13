# Stage 4 - Sale gates

Do `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product` share standstill, quarantine, withdrawal, deadstock and certificate rules, with rollback and enabling guidance?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Outlet | Gate call | Codes | Rollback | Enabling tool |
| --- | --- | --- | --- | --- |
| `cull_livestock`, `process_livestock` | `liveHeadSaleGateBlock` -> `livestockSaleGate` (`src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock`) | shared `LIVESTOCK_SALE_GATE_CODES` | returns before head/cash moves | `gate.enablingTool` |
| `send_to_processing` | `livestockSaleGate` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`) | same | before receivable/head | gate data |
| `manage_livestock action=auction|processor_delivery|sell` | `livestockSaleGate` (`src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth`, `registry-livestock.ts#manageLivestock`) | same | before mutation | gate data |
| `sell_product` (livestock products/lots) | `livestockSaleGate`/`saleGateForHerd` + `livestockResidueTest` + `livestockLotWithdrawalBlock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`) | `TRACEABILITY_INCOMPLETE`, `WITHDRAWAL_ACTIVE`, `RESIDUE_REJECTED`, lot holds | returns pre-audit state | `enablingTool` |
| Shared components | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`, `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-movements.ts#certificateForHerd`, `src/farmbench/engine/livestock-reportable.ts#orderStandstill` | - | - | - | - |

## Assessment

One shared gate is actually called by every live-animal outlet, including the auction, processor, direct cull and processing paths, and the product path adds residue/lot checks on top. Rejections return before any ledger or inventory write (verified in each handler's ordering: gate before `removeHead`/`postLedgerEntry`). The gate includes a reportable-control-zone standstill in addition to arrival standstill.

One defect carried from the previous prompt family: **F3 (Low)** - `DEADSTOCK_NOT_SALEABLE`'s enabling tool is `manage_livestock action:depopulate`, which requires an active reportable-disease standstill and does not retire dead individuals on a partial depopulation; `husbandry_task task=dispose` is the real remedy. Same root cause documented in the dead-stock audit (F2 there).

Parity conclusion: identical standstill, quarantine, withdrawal, deadstock and certificate rules across live outlets - source-verified.
