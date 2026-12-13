# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Functional.** The lab reads herd treatment and lot lineage and never mutates field, herd or machine state.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Reads herd treatments | `state.livestock` in `matchingWithdrawalActive` | source-verified |
| Reads lot lineage | `sourceHerdIdsOf` (`food-safety-residue-lab.ts:38-45`); `traceabilityComplete` | source-verified |
| Does not mutate herds | handler writes inventory result, ledger, violations, fine marker only (`:146-227`) | source-verified |
| Does not bind work orders or capacity | handler creates no work order | source-verified |
| No labour dependency | no labour import or read in the lab tool | source-verified |
| Bin-probe-like moisture not used here | residue screen uses withdrawal and traceability only | source-verified |
| Every outlet sees the same residue and lineage status | `lotConsumptionBlock` shared by `sharedOutletLotBlock` and the sale paths | source-verified |

## Trace

Lot + herds -> result -> persisted lot field -> shared sale gate.

## Notes

- The only state mutation to a physical entity is the persisted `residueTestResult` on the lot.
