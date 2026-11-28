# Stage 05 — Interaction with the enterprise (P2O5/K2O)

**Intent.** P/K effect reaches yield/quality and runoff_loss is observable; dependent reads consume persisted soil truth.

| Gate | Current source | Result |
|---|---|---|
| Soil -> sufficiency | `nutrientSufficiency`/`nitrogenStress`-family helpers read persisted P/K pools | Pass |
| Runoff consequence | `agronomy-field-weather.ts` applies `phosphorusPotassiumRunoffKgHa` to soil losses; observation tools reveal runoff | Pass |
| Yield/quality | `yield.ts`/`scoring.ts` consume sufficiency; state-derived | Pass |

**Evidence matrix:** sufficiency [source-verified Pass]; runoff applied [source-verified Pass]; yield channel [source-verified Pass].

**Findings:** none. **Regression:** + applied P/K raises sufficiency and harvest value; - over-threshold field books runoff loss visible in observation.
