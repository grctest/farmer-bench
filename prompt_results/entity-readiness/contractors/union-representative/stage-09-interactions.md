# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Consumes persisted labour/ledger state | reads the request record, the payroll bill and the clock | source-verified: `src/farmbench/engine/consultation.ts:1176-1247` |
| Binds no work order/machine/field/herd | no such lookups in the union path | source-verified: `consultation.ts:1176-1247` |
| No hidden machine capacity dependency | no capacity or operator lookup | source-verified: `consultation.ts:306-1247` |
| Cannot mutate crop/livestock state | no field or livestock write | source-verified: `consultation.ts:527-722` |
| Only state effects | consultation record and `professional_fees` entry | source-verified: `consultation.ts:436-475` |
