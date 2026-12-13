# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Functional.** Dealer interactions touch machine inventory, cash, financing and owner hours only.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Delivered machine becomes a usable asset | `machineDelivered` gate; machines in `state.machinery.machines` |
| Machine binds to work orders | capability/attachment binding (`scheduler/machine-capability.ts`) | source-verified |
| No field or herd mutation | `buy_machine` writes machines, finance, ledger, applications, wellbeing hours | source-verified |
| Owner hours are capped | 16-hour daily cap (`registry/machinery.ts:1051-1068`) | source-verified |
| No hidden labour gate | owner hours only; no crew requirement | source-verified |
| Conflict flag visible at the point of choice | `get_advice` returns `conflictOfInterest` | source-verified |

## Trace

Advice -> purchase -> machine -> work-order binding; owner hours -> wellbeing seam.

## Notes

- The delivered machine is real capacity, not a paper asset.
