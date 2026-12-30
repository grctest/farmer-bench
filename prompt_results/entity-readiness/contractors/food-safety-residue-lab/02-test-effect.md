# Stage 2 — What it actually does versus what it only records

**Stage verdict:** Partially functional (result record is real and gates sales; one
outgoing gate is broken).
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `run_residue_test` + `get_residue_status` (see stage 1). |
| Reachable | Pass | Any existing residue-tested lot can be screened; no capacity/cert gate. |
| Executed | Pass | `residueTestOutcome` consumes `withdrawalActive`, `traceable` and the persisted result (`food-safety.ts:265-331`); `withPersistedResidueResults` writes `lot.residueTestResult`. |
| Effective | Partial | `sellLivestockProduct` recomputes the residue aggregate across every saleable lot (`registry-livestock-sales.ts:888-905`) and rejects `RESIDUE_REJECTED` using the persisted result. But honey sales are blocked first by the raw-lot traceability gate (LAB-C2), and `RESIDUE_HOLD_ACTIVE` is unregistered (LAB-C1). |
| Observable / recoverable | Pass | Failed persisted lots show `passed:false` in `get_residue_status`; `dispose_residue_failed_lot` is the recovery path. |
| Settled / durable | Partial | Persisted result survives a tick and is invariant-checked; the fine booking has the LAB-H2 cash gate. |
| Repeatable / economical | Partial | Persisted result is replayed by the gates rather than re-rolled; the lab replay path differs for failed lots (LAB-M2). |

## Trace: does the record gate every outlet?

| Outlet | Reads persisted/generated residue? | Gate |
|---|---|---|
| `sell_product` livestock products | yes — `residueTestAcrossLots` over every `quantity>0` lot (`registry-livestock-sales.ts:888`) | `RESIDUE_REJECTED` (`:969`); persisted via `withPersistedResidueResults` |
| `sell_product` finished goods (`processed_*`) | `finishedGoodSaleGate` (withdrawal + traceability) then `sellFinishedGoodLot`; residue underlying `residueTestRequired` is true and the shared gate is consulted in `sellFinishedGoodLot`; no direct `residueTestAcrossLots` in `markets.ts:1372` path | `RESIDUE_REJECTED`/`WITHDRAWAL_ACTIVE` from `finishedGoodSaleGate`; residue gating for `processed_*` is indirect (`lotConsumptionBlock` where called) |
| `sell_direct` | finished goods via `finishedGoodSaleGate`; non-finished non-livestock via `lotConsumptionBlock`; livestock reuses `sellLivestockProduct` (`market-channels.ts:935,1117`) | shared codes |
| `sell_product` honey | `sellLivestockProduct` honey branch (`registry-livestock-sales.ts:558`) | `HONEY_RESIDUE_VIOLATION` / `HONEY_WITHDRAWAL_ACTIVE` |
| neighbour / donation | `sharedOutletLotBlock` → `lotConsumptionBlock` (`community.ts:292,404`) | `RESIDUE_HOLD_ACTIVE`, `TRACEABILITY_INCOMPLETE`, `UNSOUND_LOT` |
| insurance / salvage / collateral | `sharedOutletLotBlock` (`registry/insurance.ts:122`, `water-rights.ts:491`) | shared codes |

**A stored negative label is not enough:** the gate reads `lot.residueTestResult` from
persisted state in every live outlet; caller labels (`passed`, `result`) are never read by
the gate. The failure is that the return code `RESIDUE_HOLD_ACTIVE` is unregistered
(LAB-C1) and honey cannot reach the gate (LAB-C2).

## Findings

- **LAB-C1**, **LAB-C2** (Critical).
- **LAB-M6** (donation/neighbour raw-product withdrawal gap).
