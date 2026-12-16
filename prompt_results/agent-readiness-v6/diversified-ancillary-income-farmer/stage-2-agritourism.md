# Stage 2 - Agritourism

Verdict: **Fully functional**.

Goal: `offer_agritourism` respects seasonal offering ids, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events and rejection recovery.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tool | `offer_agritourism` (`src/farmbench/tools/registry/diversification.ts:152`) |
| Engine | `hostAgritourism` (`src/farmbench/engine/diversified-enterprises.ts:501`) | source-verified |
| Offerings | `AGRITOURISM_OFFERINGS` (`:32`) - seasonal ids | source-verified |
| Policy gate | active non-crop policy required above 20 heads (`policyActive`, `src/farmbench/engine/non-crop-insurance.ts:164`) | source-verified |
| Season/headcount | offering season window and daily headcount cap enforced in the handler | source-verified |
| Revenue | standing-scaled gross; labour booked in separate balanced postings | source-verified |
| Duplicates | one event per offering/day (state key) | source-verified |
| Recovery | refusal codes are specific and non-destructive (no state on rejection) | source-verified |

## Gate results

All applicable gates pass: the gross is engine-derived (no caller price), labour posts separately, and the policy prerequisite is state-derived.

No findings at this stage.
