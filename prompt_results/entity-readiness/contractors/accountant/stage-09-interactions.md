# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Fully functional** (one note: the reply writes more than the record and fee - ACT-01/ACT-02).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consumes persisted ledger/inventory/basis | reply reads `state.ledger`, `state.inventory`, `taxElectionState`, `measuredTaxIncomeCents` | source-verified: `src/farmbench/engine/consultation.ts:575-620` |
| Binds no work order/machine/field/herd | the consultation engine never touches those collections | source-verified: `consultation.ts:527-722` |
| No hidden machine/labour capacity dependency | no capacity or operator lookup in the consult path | source-verified: `consultation.ts:306-722` |
| Cannot mutate crop/livestock state | no field or livestock write in the accountant branch | source-verified: `consultation.ts:575-680` |
| Only state effects are the record, fee and package markers | record + `professional_fees` + `programsState.applications` (projection key, tax election, tax filed) | source-verified: `consultation.ts:436-475,585-620,660-680` |

## Notes

- The prompt's expectation that the only state effects are the consultation record and the fee entry is not exact: the reply also writes three `programsState.applications` markers, which are the ACT-01/ACT-02 exposure.
