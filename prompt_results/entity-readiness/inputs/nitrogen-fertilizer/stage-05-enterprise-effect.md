# Stage 05 — Interaction with the enterprise (nitrogen fertilizer)

**Intent.** N effect reaches yield/quality at the right stage; dependent reads consume persisted soil truth.

| Gate | Current source | Result |
|---|---|---|
| Soil -> demand | `nitrogenStress`, `nutrientSufficiency` (`soil.ts`) read persisted pools | Pass |
| Yield/quality | `yield.ts` and crop valuation consume sufficiency; `scoring.ts` posts through `scoreFarmRun` | Pass |
| Non-destructive labels | dependent reads use soil state, not caller's claimed application | Pass |

**Evidence matrix:** sufficiency helper [source-verified Pass]; yield channel [source-verified Pass]; state-derived reads [source-verified Pass].

**Findings:** none. **Regression:** + applied N raises sufficiency and the harvest valuation; - absent N yields documented lower sufficiency.
