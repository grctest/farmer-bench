# Stage 5 — Creep zones

**Verdict: Real for natural farrowing; inert for tracked newborn cohorts.**

## Design intent

`assessCreepZone` should protect piglets in a warmed creep zone with feed access and shelter.

## What works

- [source-verified] `assessCreepZone` (`livestock-ration.ts:620+`) returns `CREEP_OK` / `CREEP_CHILLED` with a piglet loss head; `herdDiscipline` charges `min(pigletHead, creep.pigletLossHead)` (`livestock-husbandry.ts:465-473`).

## What is broken or missing for the agent

- [source-verified] The creep gate is `if (calvedSwine)` (`livestock-husbandry.ts:465`), derived from `calved && species === 'swine'` in the tick (`livestock-tick.ts:731`). The new `daysSinceBirth <= 21` condition at `:449` applies only to the brooder gate, so a purchased-bred or already-farrowed herd with `daysSinceBirth <= 21` and `creepZoneWarmed === false` never takes the 25% piglet loss (H2).

## How to fix

- Mirror the brooder gate: evaluate creep when `calvedSwine === true` OR (`speciesId === 'swine'` AND `daysSinceBirth <= 21`), using `newbornHeadFor` for the cohort.

## Renewal (current source)

Stage is fully functional: `herdDiscipline` now evaluates creep on `calvedSwine || (daysSinceBirth <= 21)` (`livestock-husbandry.ts:457-458`) with `newbornHeadFor`, so tracked newborn cohorts take the chilled-creep loss. Former H2 is resolved.
