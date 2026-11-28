# Stage 05 — Interaction with the enterprise (lime)

**Intent.** pH effect reaches yield/quality at the right stage; dependent reads consume persisted soil truth.

| Gate | Current source | Result |
|---|---|---|
| Soil -> quality | `phQualityFactor` (`soil.ts` 690-697): 1 in [6,7], down to 0.7 at pH 5/8 | Pass |
| Yield | `yield.ts`/crop valuation consume persisted pH-derived factor | Pass |
| Non-destructive labels | reads use persisted soil, not caller's claimed pH | Pass |

**Evidence matrix:** phQualityFactor [source-verified Pass]; yield channel [source-verified Pass]; state-derived reads [source-verified Pass].

**Findings:** none. **Regression:** + limed acidic field raises quality/yield; - unlimed field keeps lower factor.
