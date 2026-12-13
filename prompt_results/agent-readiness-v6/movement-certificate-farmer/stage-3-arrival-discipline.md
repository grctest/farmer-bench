# Stage 3 - Arrival discipline

After buying or introducing stock, is an early sale blocked by a state-derived arrival standstill, purchase-record requirement and certificate timing, with an observable release path identical across outlets?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/state | Engine | Persisted | Observation | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Purchase record | `buy_livestock` | `appendHerdMovement({kind:'purchase'})`; `purchaseOnFile` persists date and certificate | `herd.movements`, `herd.purchaseOnFile` | movement read | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` | source-verified |
| Standstill | every sale/movement | `arrivalStandstill(herd.movements, ordinal, purchaseOnFile)`; `ARRIVAL_STANDSTILL_DAYS` = 6 | - | `STANDSTILL_BLOCK` with `daysRemaining`; enabling tool `manage_livestock action:standstill_status` | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `#ARRIVAL_STANDSTILL_DAYS` | source-verified |
| Certificate timing | sale outlets | `certificateForHerd(herd, ordinal)` returns the newest certificate issued on or before the sale ordinal; a herd with a purchase on file but no certificate -> `CERTIFICATE_REQUIRED` | `movements[].certificateId`, `purchaseOnFile` | enabling tool `manage_livestock action:movement` | `src/farmbench/engine/livestock-movements.ts#certificateForHerd` | source-verified |
| Release | movement permit or days elapsing | standstill is purely date-derived; no caller clear flag is honoured (`IGNORED_MOVEMENT_CLEAR_FLAGS`) | - | status read clears | `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` | source-verified |
| Outlet parity | sell/auction/processor/cull/process | `livestockSaleGate` calls the same `arrivalStandstill` | - | identical code | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |

## Assessment

Arrival discipline is state-derived and shared: a caller cannot clear it, the release is the passage of six days or a certificate, and every outlet reads the same gate. The certificate needed by a later sale survives trimming because `purchaseOnFile` persists it even when the purchase row is dropped - but the row-pinning used to preserve it is exactly what overflows the cap (F1). No additional finding at this stage.
