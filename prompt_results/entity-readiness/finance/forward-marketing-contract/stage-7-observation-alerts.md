# Stage 7 - Observation and alerts

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Terms readout | `get_contract_terms` | `tools/registry/quotes.ts:703-757` | source-verified |
| Settlement readout | `get_contract_settlement` | `quotes.ts:759-794` | source-verified |
| Delivery/payment deadlines | `namedDeadlines` | `engine/observe-alerts.ts:525-553` | source-verified |
| Buyer default alert | `BUYER_DEFAULT`, `BUYER_DEFAULT_WRITE_OFF`, `COLLECTION_PENDING` | `marketing-contracts.ts:952-985` | source-verified |
| Force-majeure status | `forceMajeureClaimStatus` from state | `quotes.ts:735-744` | source-verified |
| Observation view | `buildObservation` contract view | `engine/observe.ts` (contract view) | source-verified |

## Trace

Terms, settlement lines, deadlines and default notices are all state-derived. The earlier caveats FWD-01/FWD-02 do not reproduce (rows price off their own crop; force majeure reads state).

## Gap

`get_contract_terms` filters with `contractId.length === 0 || contract.id === contractId || contract.status === 'open'` (`quotes.ts:716-721`). Passing one contract id therefore returns that contract **plus every open contract**, which is misleading for a targeted query.

## Stage verdict

**Partially functional.** Disclosure is broad and state-derived, but the id filter is wrong and the blacklisted-buyer stall (stage 4) is not disclosed.
