# Stage 3 — Arrival discipline

## Stage verdict

Partially functional. Purchases append a movement record that drives the six-day arrival standstill and the authoritative sale gate; certificate timing is state-derived, but ledger rollover can eventually erase the purchase premise that the gate relies on (source-verified; runtime not re-probed).

## Scope

Buy or introduce stock, then attempt an early sale; verify the arrival standstill, purchase-record requirement, certificate timing and release path are state-derived and identical across sale outlets.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `buy_livestock` via `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (:1034-1286); sale tools M/A/E. | source-verified |
| Provider schema / fallback / aliases | `buy_livestock` admits `counterpartyId`, `head`/`headCount`, `species`; sale tools admit `certificateId` but never accept a gate code. | source-verified |
| Dispatcher validation | `validateToolArgs`; cash/housing/species checks precede mutation. | source-verified |
| Handler | `#buyLivestock` appends `kind:'purchase'` movement (:1171-1190); outlets call `livestockSaleGate` before crediting cash. | source-verified |
| Engine mutation | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` reads movement kind/date; `src/farmbench/engine/livestock-movements.ts#certificateForHerd` (:268-289) requires a certificate dated on/before sale when a purchase is on file. | source-verified |
| Scheduler / Night caller | Clock advances via `runTick`; standstill is computed from absolute day, not a Night write. | source-verified |
| Persisted state / invariants | Purchase movement row, `herd.premisesId`; `assertLivestock`. | source-verified |
| Observation | `get_herd_status.standstill`, `get_livestock_movements`, alerts with enabling tools. | source-verified |
| Ledger / NAV / scoring | Early sale rejected without cash posting; after release, sale posts once. | source-verified |

## Positive path

A bought herd is blocked for six days; once the standstill clears and a certificate is on file, `livestockSaleGate` returns `OK`.

## Negative / guard path

Early sale → `STANDSTILL_BLOCK` with `daysRemaining`; missing certificate after standstill → `CERTIFICATE_REQUIRED`; both leave state and cash unchanged.

## Citations

`src/farmbench/tools/livestock/registry-livestock-sales.ts:1171-1190`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`; `src/farmbench/engine/livestock-movements.ts#certificateForHerd` (:268-289); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.

## Stage findings

- **MV-01 — High (stage 7):** the purchase record that enables both the standstill and the certificate requirement is subject to the 256-row cap.
