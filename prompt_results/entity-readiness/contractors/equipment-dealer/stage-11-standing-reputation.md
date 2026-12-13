# Stage 11 - Standing and reputation

Verdict: **Functional, standing-neutral.** Dealer advice and purchases move no counterparty band; the seller conflict is disclosed but has no standing effect.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Advice source declares the seller conflict | `info-network.ts:106-114` (`sellsRecommendation: true`) |
| Conflict is surfaced to the agent | `registry/info-advice.ts:775` |
| No reputation write in the advice path | grep of `record*Reputation` callers: none in `info-advice.ts` | source-verified |
| No reputation write in the machinery purchase path | `registry/machinery.ts` has no reputation call | source-verified |
| `COUNTERPARTY` has no dealer interaction caller here | `engine/reputation.ts#COUNTERPARTY`; no dealer key write found | source-verified |
| A failed/successful purchase does not silently improve standing | nothing writes standing | source-verified |

## Trace

Advice -> recommendation; purchase -> machine/loan. No standing state touched.

## Notes

- EQD-03 records this explicitly. If the dealer is later given a standing band, it must be persisted and read by a real price or gate.
