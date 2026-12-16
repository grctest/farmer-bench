# Stage 2 - View application

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/runner/observability.ts#applyObservability` (observability.ts:185-275) rewrites the view only:

- `full`: returns the input object unchanged (190);
- `noisy`: transforms fields and herds with seeded noise and makes alerts ambiguous (196-211);
- `delayed`: filters notices, empties postings/events, filters alerts (213-240);
- `missing`: removes whole records from fields/herds/workOrders/notices and republishes their counts (242-275).

Every non-full level returns a new object (`{...observation, ...}`), so the caller's observation is never mutated. `observabilityReportKey` builds a deterministic `level:seed` key and `reportKey` is hashed from it (277-280, 193-194), so results group without exposing the seed.

`applyAgentObservability` (342-...) projects generic read data through the same policy (CURRENT_DAY_KEYS, MISSING_RECORD_KEYS, NOISY_NUMERIC_KEYS, protected keys), applied by the dispatcher only to read-only tool results (dispatcher-transcript.ts:69-80).

## What is broken or missing

- Noisy touches only a fixed numeric-key list (observability.ts:317-324); other numeric fields are unperturbed, so "noisy" is partial.
- Missing has no count repair for derived fields beyond the four main collections (stage 6).

## Fix

- Document the perturbation scope on the level's `observability.notes`, and centralize count repair so a new derived count cannot be forgotten.
