# Stage 4 — Information output

Question: does `scoutingObservation` produce a result the agent can act on rather than a notice?

## What works

- `src/farmbench/engine/scouting.ts#scoutingObservation` draws focus-specific noise on the `advice` stream keyed by `field:focus`, publishes observed values, a precision and an 80% error band, and `createScoutingRecord` persists it with cost and owner hours (source-verified).
- The persisted history is consumed by `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`, which refuses a spray when no matching scouting record exists (`SCOUT_REQUIRED` naming `scout_field`/`scout_field_visit`), when it is older than the freshness window, when the latest treatment is below threshold (`BELOW_ACTION_THRESHOLD`), or when pressure is too high. That is a real work-order gate.
- `appendScoutingRecord` prepends and slices to the 12-visit cap, and `summarizeScoutingHistory` sorts focus keys deterministically.

## What is broken or missing

- A same-day free field walk (`scout_field`) can satisfy the same freshness/threshold gate as the paid `scout_field_visit`; the paid visit's advantage is only its focus-specific precision (F4).

## Evidence

- Source-verified: `scouting.ts`; `field-work-resistance.ts` lines 118–240.
