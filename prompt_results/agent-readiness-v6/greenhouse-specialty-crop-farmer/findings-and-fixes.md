# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## GRH-01 (High) — Protected-cultivation margin unproven
- Evidence class: source-verified absence / historical.
- File/symbol: `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Why: Structure capital, postharvest line capital and nightly energy are real debits (`greenhouse-climate.ts:454-462`, `:486-491`), but no committed fixed-seed 365-day run proves a greenhouse cycle repays them.
- Exact fix: Commit a seed-42 protected-cultivation fixture (one structure, one line, two crop cycles) and assert NAV after energy/capital is higher than the no-structure baseline; publish it in `lat.md/agent-readiness.md`.
- Positive regression: two crop/postharvest cycles repay structure + line capital and end with higher NAV.
- Negative regression: a structure with no harvest ends with lower NAV than not building it.

## GRH-L1 (Low) — Dead aggregated-energy guard in the greenhouse Night pass
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` (`:477-493`).
- Why: `aggregatedEnergyPostedThisNight` searches for a posting memo `'Protected-structure energy'`, but that memo is only produced later in the same function (`:489`); per-field climate energy uses `Greenhouse energy: <fieldId>` (`:457`). The guard therefore never observes a prior posting and is effectively dead. The `climateFieldIds` skip prevents an actual double charge, so this is localized drift, not a money bug.
- Exact fix: Either remove the guard and rely on `climateFieldIds`, or check for `Greenhouse energy: ${structure.fieldId}` if the intent is to suppress structure energy when climate already billed that field.
- Positive regression: a structure whose field has climate is charged exactly once per night.
- Negative regression: a structure with no climate is still charged once (`PROTECTED_STRUCTURES[kind].energyCentsPerNight`).

## GRH-L2 (Low) — Scout cooldown returns a bare `PREREQUISITE`
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` (`:539-541`).
- Why: A scout within 3 days returns `{ ok:false, code:'PREREQUISITE' }` with no enabling hint or remaining-days data, unlike other rejections that name the enabling tool.
- Exact fix: Return `{ code:'PREREQUISITE', data:{ daysUntilScout: 3 - sinceScout, enablingTool: 'manage_greenhouse action=status' } }`.
- Positive regression: scouting after the cooldown succeeds.
- Negative regression: scouting twice in 3 days returns the remaining-days hint and mutates nothing.
