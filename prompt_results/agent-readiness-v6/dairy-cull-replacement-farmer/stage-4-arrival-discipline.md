# Stage 4 — Arrival discipline

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do purchase movements, the six-day arrival standstill, quarantine, withdrawal and certificate prerequisites apply before resale or processing?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` (1378), `#ARRIVAL_STANDSTILL_DAYS` (6); `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `#certificateForHerd`; `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` |
| Movement record | purchase row retained as the earliest movement even at the cap, so standstill stays provable (`HERD_MOVEMENT_CAP` 256) |
| Persisted state | movements, health episodes, quarantine, treatments
| Observation | sale-gate refusal codes and enabling tools
| Ledger/NAV | no cash while blocked
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Note
Movement paperwork is required for departures; the arrival standstill is derived from the retained purchase record rather than a caller certificate.
