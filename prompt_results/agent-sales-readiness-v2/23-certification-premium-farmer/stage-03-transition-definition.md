# Stage 3 - Transition definition

Check `ORGANIC_TRANSITIONAL_DEFINITION`; is the transitional status honoured by the sale path?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Definition | `organic_transitional`, premium 9%, audit 35%, transition_years 0 | `src/farmbench/engine/certifications.ts:29-41` | source-verified |
| Effective status | `applying` until transition end, then `certified` | `src/farmbench/engine/certifications.ts:68-95` | source-verified |
| Sale path filter | `activeCertifications` uses `certificationStatus(...) === 'certified'` | `src/farmbench/engine/certifications.ts:206-215` | source-verified |
| Definition list | appended to catalog definitions | `src/farmbench/engine/certifications.ts:172` | source-verified |

## Trace

Because `transition_years` is 0, the application is certified on creation and immediately
eligible for the 9% premium at settlement. The transitional status is honoured by the same
effective-status function the sale path uses, so a definition change would flow through.

## Verdict

Fully functional. The zero-year transition is an intentional one-season profile (see F23-2).
