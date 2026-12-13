# Stage 11 - Standing and reputation

Verdict: **Functional, explicitly standing-neutral.** No claim, denial or appeal moves a standing band; this is documented rather than cosmetic.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| The adjuster relationship is declared standing-neutral | `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:81` (`standingNeutral: true`) |
| No reputation key is read or written by insurance tools | no `reputation` import in `registry/insurance.ts`; grep shows no `record*Reputation` caller in the insurance path | source-verified |
| No buyer/counterparty band prices an indemnity | indemnity reads policy terms and state yield only (`insurance-engine.ts:383-411`) | source-verified |
| Denial has a live consequence elsewhere (appeal) | denial notice -> `appeal_insurance_denial` (`registry/insurance.ts:948-1108`) | source-verified |
| Any status band shown is the service descriptor, not a drifting cosmetic score | `get_insurance_status` publishes `adjusterService` verbatim (`observe.ts:1253`) | source-verified |

## Trace

Claim/denial -> notice -> appeal tool. No path updates `reputationState` or a buyer band.

## Notes

- The prompt asks to flag standing-neutrality explicitly; INS-07 records it. It is honest design, not a missing mechanic.

## Table fix note

The row `indemnityCentsFromPolicy is pure` is source-verified (no mutation in the function).

| Claim | Evidence | Class |
|---|---|---|
| Indemnity calculation is pure | `insurance-engine.ts#indemnityCentsFromPolicy:383-411` | source-verified |
