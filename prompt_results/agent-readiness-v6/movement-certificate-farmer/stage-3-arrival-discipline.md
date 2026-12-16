# Stage 3 — Arrival discipline

Verdict: **fully functional**
Evidence: source-verified.

## Question
After buying or introducing stock, is an early sale blocked by a state-derived standstill, purchase record and certificate timing, with one release path shared by every outlet?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` (1378), `#ARRIVAL_STANDSTILL_DAYS` (6); `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` |
| Purchase proof | earliest purchase movement retained at the cap (see stage 2 for the off-by-one)
| Persisted state | movements, health episodes
| Observation | gate refusal code + enabling tool
| Ledger/NAV | no cash while blocked
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Note
The standstill is derived from the purchase record, so the retention pin is essential - and the same pin is what triggers MV-1 at the cap.
