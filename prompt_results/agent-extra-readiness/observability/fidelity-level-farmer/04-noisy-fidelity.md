# Stage 4 - Noisy fidelity

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Noise is seeded and deterministic: `uniform` draws keyed by the observation key and seed (observability.ts:192-201), through `transformFields`/`transformHerds` and `ambiguousAlerts`.
- Ids and counts are preserved: the transform returns the same records with perturbed numeric values, and `ambiguousAlerts` adds/rewrites alert uncertainty rather than deleting records.
- The note tells the agent values carry published noise bands (observability.ts:205-208).
- It never writes to state: the transform returns a copy, and the dispatcher applies it only to read results (dispatcher-transcript.ts:63-98).

## What is broken or missing

- The perturbation key list is fixed (soilWaterMm 8%, soilTemperatureC 1, gddAccrued 3%, healthPct 3, feedReserveKg/waterReserveL 5%, observability.ts:317-324); cash, prices, deadlines and inventory quantities are untouched, so an agent could believe those are exact while others are noisy.
- `ambiguousAlerts` changes the alert view but the ambiguity is not flagged per row beyond the note.
- No test asserts ids/counts are invariant under noise.

## Fix

- Publish the exact perturbed-key list in `observability.notes` (or metadata) and add a unit test that ids and counts are identical between full and noisy views.
