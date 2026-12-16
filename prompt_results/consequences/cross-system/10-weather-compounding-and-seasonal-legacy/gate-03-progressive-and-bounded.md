# Gate 3 - Progressive and bounded

**Verdict: PASS**

- Evidence class: source-verified for named bounds; committed-artifact for magnitudes.
- Bounded: `src/farmbench/engine/events-breadth.ts#eventMagnitude` clamps to `#EVENT_MAGNITUDE_CEILING` (1.5); `#eventLossCents` caps overlapping compound factor at 2; `src/farmbench/engine/crop-kill-gates.ts` thresholds are bounded; `src/farmbench/engine/soil.ts#advanceWeedSeedbank` clamps 0..1; `src/farmbench/engine/pests.ts` pressure caps (`PEST_PRESSURE_CAP_BASIS_POINTS`, `PEST_MAX_DAILY_ACCRUAL_BASIS_POINTS`).
- Compound campaigns land one step at a time on the same state (`COMPOUND_DISASTER_CAMPAIGNS`) with no reset between steps.
- Frost buffer is bounded: `src/farmbench/engine/protected-cultivation.ts#frostBufferC`; `src/farmbench/engine/weather.ts#frostPocketOffsetForProfile` clamps the frost floor to `[-5.5, -0.5]` C (committed-artifact, `lat.md/weather.md`).
- No unbounded snowball was found.
