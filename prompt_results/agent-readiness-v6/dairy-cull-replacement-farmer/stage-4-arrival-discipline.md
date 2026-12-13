# Stage 4 - Arrival discipline

Do purchase movements, the six-day arrival standstill, quarantine, withdrawal and movement-certificate prerequisites gate resale/processing?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Outlet | Engine | Persisted | Observation / code | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Purchase movement | `buy_livestock` | `appendHerdMovement({kind:'purchase'})` with premises and counterparty | `herd.movements` | - | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | source-verified |
| Arrival standstill | every live outlet via the shared gate | `arrivalStandstill(herd, clockOrdinal)`; `ARRIVAL_STANDSTILL_DAYS` = 6; `STANDSTILL_BLOCK` with `daysRemaining` | purchase movements | `enablingTool: manage_livestock action:standstill_status` | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `#ARRIVAL_STANDSTILL_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Quarantine | same | `QUARANTINE_BLOCK` while `quarantineUntilDay` is active | herd quarantine | same | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Withdrawal | same | `WITHDRAWAL_BLOCKED` / `WITHDRAWAL_ACTIVE` / `COHORT_MIXED_WITHDRAWAL` via `saleGateForHerd` | treatments | same | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed` | source-verified |
| Certificate | same | `CERTIFICATE_REQUIRED` when movements exist without a certificate; `TRACEABILITY_INCOMPLETE` for lots | `movements[].certificateId` | `enablingTool: manage_livestock action:movement` | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`certificateForHerd`) | source-verified |
| All outlets | live sale, auction, processor, product lot, carcass | the gate is called by `liveHeadSaleGateBlock` and the product-lot paths | - | identical codes | `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock` | source-verified |

## Assessment

The six-day standstill exists and is enforced by the one shared gate that every outlet calls, together with quarantine, withdrawal, certificate and deadstock checks. Rejections are specific and non-destructive (they return before cash or inventory moves). No finding at this stage.
