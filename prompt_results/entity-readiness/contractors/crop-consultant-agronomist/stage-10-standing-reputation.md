# Stage 10 - Standing and reputation consequences

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Standing is persisted state | `COUNTERPARTY.agronomist` and `COUNTERPARTY.cropConsultant` keys in `state.reputation.counterparties` | source-verified: `src/farmbench/engine/reputation.ts:18-41,131-160` |
| Booking updates it | +1 to both agronomist and crop_consultant | source-verified: `src/farmbench/engine/consultation.ts:486-497` |
| Settlement updates it | +1, or -1 when the reply advises `seek_second_opinion` | source-verified: `consultation.ts:697-720` |
| Cancel reverses it | -1 to both | source-verified: `consultation.ts:1490-1510` |
| Accuracy applied consistently | confidence = `(0.86 * briefQuality - 0.12 + noise)` (no vet terms multiplier) | source-verified: `consultation.ts:555-565` |
| Conflict flag durable | persisted `conflictOfInterest` on the record, `conflictNoted` after reply | source-verified: `consultation.ts:436-450,639` |
| Observable | status publishes `cropConsultantStanding`; observation alerts carry the enabling tool | source-verified: `src/farmbench/tools/registry/consultation.ts:213-227`; `consultation.ts:1329-1390` |

## Notes

- The specialist and the information source are two standing records for the same expert, both moved by the consult path.
