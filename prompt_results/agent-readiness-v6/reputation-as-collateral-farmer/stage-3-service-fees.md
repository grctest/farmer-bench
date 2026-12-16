# Stage 3 - Service fees

Verdict: **Partially functional**.

Goal: vet, nutritionist and contractor fees fall with standing through the documented multiplier.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Fee helper | `reputationServiceFeeMultiplier` (`src/farmbench/engine/reputation.ts:119`) = `2 - reputationPriceMultiplier(score)` | source-verified |
| Consultation fee | `requestConsultation` applies it **only** when `specialistId === 'vet'`, else 1 (`src/farmbench/engine/consultation.ts:463-471`) | source-verified |
| Published standing | nutritionist and agronomist multipliers are returned by `nutritionistConsultStanding` (`:1665`) and `cropConsultantStanding` (`:1679`) for readouts | source-verified |
| Vet terms | `advanceConsultationNight` scales reply confidence by `reputationTermsMultiplier(vet score)` (`:601`) | source-verified |
| Other fee consumers | input supplier fee (`input-market.ts:690`), animal care (`animal-care.ts:1640`), vet call (`livestock/call-vet.ts:49`), input quote (`market-input-quote.ts:81`) | source-verified |

## Gate results

- Exposed: pass.
- Reachable: pass.
- Executed: pass (vet) - the multiplier is applied at booking.
- Effective: **partial** - nutritionist/agronomist standing is published but does not reduce their cash fee (REP-01).
- Observable: pass - the readout shows the multiplier that will not be charged.
- Settled/durable: pass.
- Repeatable: pass.

Finding: REP-01 (Medium).
