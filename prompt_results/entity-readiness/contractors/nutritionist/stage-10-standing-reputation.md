# Stage 10 - Standing and reputation consequences

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| `COUNTERPARTY.nutritionist` is persisted state | key in the counterparty table and in `state.reputation.counterparties` | source-verified: `src/farmbench/engine/reputation.ts:18-41,131-160` |
| Booking updates standing | +1 | source-verified: `src/farmbench/engine/consultation.ts:501-508` |
| Settlement updates standing | +1, or -1 for `seek_second_opinion` | source-verified: `consultation.ts:697-720` |
| Cancel reverses standing | -1 | source-verified: `consultation.ts:1498-1510` |
| Accuracy/bias applied consistently | confidence = `(0.82 * briefQuality - 0.10 + noise)`, no vet terms | source-verified: `consultation.ts:555-565` |
| Conflict flag durable and observable | persisted on the record; shown in status | source-verified: `consultation.ts:436-450,639`; `src/farmbench/tools/registry/consultation.ts:220-235` |
| Second opinion exists when conflict disclosed | `resolveSecondOpinion` accepts nutritionist/nutrition | source-verified: `consultation.ts:1019-1070` |
| `consult.reliability` reflects accuracy | named stream scaled by catalog accuracy | source-verified: `consultation.ts:547-560` |
| Caller cannot supply standing | no score/band arg | source-verified: `consultation.ts:402-414` |

## Notes

- The nutritionist is one of three specialists (vet, agronomist, nutritionist) with a counterparty standing record.
