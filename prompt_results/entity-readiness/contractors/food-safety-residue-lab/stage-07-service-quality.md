# Stage 7 - Service quality and gates

Verdict: **Functional.** The outcome reads real treatment and lineage state, the withdrawal clock is honoured, lineage is checked at every outlet, and the apiary block turns on live state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Outcome reads real treatment records | `matchingWithdrawalActive` from `state.livestock` treatments | source-verified |
| Lineage is checked on the sale path | `lotConsumptionBlock:875-881`; `sharedOutletLotBlock` defaults per outlet | source-verified |
| Neighbour sales relax traceability only for residue-tested products | `sharedOutletLotBlock:967-969` | source-verified |
| Honey apiary block is state-derived | `apiarySaleBlocked:1008-1023` (`honeyResidueViolationActive` or lot hold) | source-verified |
| Apiary withdrawal clock is a tick clock | `apiaryWithdrawalActive:447-454`; `lotHoldActive:473-478` | source-verified |
| Bottling does not clear the sale-time hold | `apiarySaleBlocked` re-reads the clock; `lotHoldUntilTick` set from colony withdrawal | source-verified |
| Traceability requires a real origin reference | `traceabilityComplete:388-411` | source-verified |

## Trace

Treatment -> withdrawal; lot -> lineage -> traceability; honey -> colony residue/withdrawal -> `apiarySaleBlocked` -> sale refusal.

## Notes

- The gates are state-based, not notice-based.
- LAB-01 is the one clearance path that trusts a caller.
