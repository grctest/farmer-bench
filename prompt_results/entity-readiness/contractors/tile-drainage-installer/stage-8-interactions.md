# Stage 8 — Interaction with fields, herds, machines, and staff

Verdict: **Partially functional** (field binding is correct; owned-machine wear/fuel is charged for a contractor-branded job). Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| Booking consumes a real `fieldId` in phase M/A/E | `machinery.ts:898–899` (fieldId aliases), `994–997` (lookup), `891` (phase) | source-verified | pass |
| Only the named field's soil state changes | `crop-operations.ts#applyFieldOperationCompletion` 1045–1049 finds by `order.fieldId`, writes `fields[fieldIndex]` only (1162–1180) | source-verified | pass |
| Hired crew substitutes without owned labour double-count | contractor order uses `machineId:'CONTRACTOR'`, `operatorId:'CONTRACTOR'` (`machinery.ts:1292–1293, 1375–1376`; `coop-system.ts:301–302`); `labor-system.ts:641` excludes `'CONTRACTOR'` from fatigue hours | source-verified | pass for labour |
| Owned machine not consumed by contractor job | `machinery.ts:1330–1368` selects the first available owned machine and applies `applyMachineWear` + fuel bill despite `machineId:'CONTRACTOR'` | source-verified | **fail (`TDI-M3`)** |
| No-till / conservation rules respected | `crop-operations.ts#tillagePolicyFor` 1103 (residue retention), `plowRequiredNext` cleared 1144–1161; `machinery.ts` configure option `no_till_coulter` exists in buy path | source-verified | pass (documented gate) |
| Neighbouring fields/herds unaffected | field-index-scoped write (above); no herd mutation in hire handler | source-verified | pass |
| Distinct from `till`, `combine_harvest`, `plant` | separate `service` IDs (`machinery.ts:92–102, 953–970`) and `opMap` 1224–1234; but `tiling` maps to the **same** `till` operation and same synthetic path as `till` (`1228`, `1231`) | source-verified | **conflated (`TDI-C1`, `TDI-H3`)** |
| Distinct from custom-work-as-contractor (`custom-job-market.ts`) | that module maps `custom_tillage/custom_harvest/custom_spraying` only (`custom-job-market.ts:103–107`); separate surface | source-verified | pass |

## Full trace

- **Public tool/action + exact schema:** `hire_contractor` (`service`, `fieldId`, `acres`); no machine/operator arguments. `install_tile` for the genuine drainage path.
- **Registration / availability predicate:** `machinery.ts:885–891`, external-labour gate.
- **Handler:** `machinery.ts:994–1009` (field/acres), `1224–1234` (op map), `1287–1308` (synthetic till), `1330–1368` (owned machine wear/fuel), `1370–1406` (work order + reputation).
- **Engine mutation:** `state.fields[i]` tillage fields; `state.machinery.machines` wear; `state.workOrders` append; `state.ledger` fuel + contractor expense; `state.finance.cashCents` reconciled from ledger (`1395–1399`).
- **Scheduler/Night caller:** booked path via `coop-system.ts:402–515` (no owned-machine wear/fuel there — asymmetry with immediate path).
- **Persisted state + invariants:** `workOrders` records `status:'complete'`, `progressPct:100`, `machineId:'CONTRACTOR'`; `assertStateInvariants` covers work-order seams generically.
- **Observation / alert:** field drainage/tillage readouts (`observe.ts:535–540`, `lastTillageDay` not in the contractor block); no alert distinguishing `tiling` from `till`.
- **Ledger / NAV settlement:** contractor expense once; fuel expense if an owned machine was found (`machinery.ts:1355–1367`) — the source of `TDI-M3`.
- **Exact source symbols:** `machinery.ts:898–899, 994–1009, 1224–1234, 1287–1308, 1330–1368, 1370–1406`; `crop-operations.ts:1045–1049, 1103, 1144–1180`; `labor-system.ts:641`; `coop-system.ts:280–318`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · Effective **pass for till, fail for drainage** · Observable+recoverable **pass** · Settled+durable **pass** · Repeatable+economical **partial**.

Findings: `TDI-M3` (Medium), `TDI-C1` (Critical).
