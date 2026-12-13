# Stage 10 - Standing and reputation consequences

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| `COUNTERPARTY.vet` is real state | key `'vet'` in the counterparty table, stored under `state.reputation.counterparties` | source-verified: `src/farmbench/engine/reputation.ts:18-41,131-160` |
| Consult updates standing | +1 at booking; +1 at settlement (or -1 when the reply advises `seek_second_opinion`); -1 on cancellation | source-verified: `src/farmbench/engine/consultation.ts:477-485,697-720,1490-1498` |
| Procedures update standing | `call_vet` +1; `issue_vet_script` +1; euthanasia +1 | source-verified: `src/farmbench/engine/livestock/call-vet.ts:76-88`; `src/farmbench/tools/registry/animal-care.ts:1560-1574,1695-1710` |
| Fee reads the standing | `reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet))` | source-verified: `consultation.ts:402-414`; `livestock/call-vet.ts:43-53` |
| Reliability applied consistently | confidence = `(0.90 * briefQuality - 0.04 + noise) * vetTerms`, clamped 0.3..1 | source-verified: `consultation.ts:540-570` |
| Terms multiplier | `0.9 + score/500` (0.9..1.1), neutral 1.0 at score 50 | source-verified: `reputation.ts:114-117`; `consultation.ts:540-547` |
| Observable | `manage_consultation action=status` publishes `vetStanding {score, price, terms}` | source-verified: `src/farmbench/tools/registry/consultation.ts:213`; `consultation.ts:1532-1540` |
| Caller cannot supply standing | no tool argument writes a score/band/multiplier | source-verified: `consultation.ts:402-414`; `reputation.ts:119-129` |
| `consult.reliability` reflects accuracy | reply draw is on the named `consult.reliability` stream and scaled by catalog accuracy | source-verified: `consultation.ts:547-560` |
| Durable | reputation is persisted state validated by `assertReputation` | source-verified: `src/farmbench/engine/state/invariants.ts:186`; `reputation.ts:131-160` |

## Notes

- A vet reply that advises verification decrements the relationship even though the vet's advice was honest; this is a design choice of the standing model, not a defect.
- The vet is one of three specialists (with agronomist and nutritionist) that move standing; accountant, lawyer and union rep have no counterparty key.
