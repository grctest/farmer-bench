# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Fully functional** (the only state effects are the record, the fee and the review marker).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consumes persisted contract/counterparty/ledger state | reads the ledger/cash-flow and the request record; the verdict is stored on the request | source-verified: `src/farmbench/engine/consultation.ts:527-637` |
| Binds no work order/machine/field/herd | no such lookups or writes in the lawyer path | source-verified: `consultation.ts:527-722` |
| No hidden capacity/labour dependency | no capacity or operator lookup | source-verified: `consultation.ts:306-722` |
| Cannot mutate crop/livestock state | no field or livestock write | source-verified: `consultation.ts:527-637` |
| Only state effects | consultation record, `professional_fees` entry, `contractReview` field on the record | source-verified: `consultation.ts:436-475,628-637` |
