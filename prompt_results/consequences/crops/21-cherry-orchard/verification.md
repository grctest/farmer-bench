# Verification — cherry orchard

## Run identity
seed `42` (repeat 1/2/3), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for bearing/removal; even 730 cannot bear),
`realism_v1` only for weather seams.

## Verified (source-verified)
- `cherry` profile: label Cherry orchard, 1000 chill, dormancy 355–65, thin 105–165, bearing 5,
  biennial 0.1, target 68, establishment 2,000,000¢/ac, prune 26,000¢/ac, thin 28,000¢/ac,
  10,000 lb/ac at 90¢/lb (`src/farmbench/engine/perennial-blocks.ts:134-149`).
- `cherry` absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-61`).
- Tool surface, phases, aliases, required alternatives (`src/farmbench/tools/registry/perennial-blocks.ts:137-589`,
  `src/farmbench/tools/registry.ts:374-379`).
- Factor terms, penalties, biennial rule, clamp (`perennial-blocks.ts:1275-1318`).
- Bearing gate, lot valuation (`850-990`); sale/refusal/lien/disposal (`1001-1190`).
- Removal salvage basis (`1193-1272`); monthly structure wear (`src/farmbench/engine/finance/structure-wear-night.ts:21-31`).
- Frost hardiness `-2°C`, provisional list (`src/farmbench/engine/water-rights.ts:1180,1197`).
- Host group `cherry: 'orchard_replant'` (`src/farmbench/engine/crop-quality.ts:1637`).
- Alert fields and severity (`perennial-blocks.ts:1395-1518`).

## Not verified
- Any runtime path: **runtime behaviour not re-probed**. No probe, test, lint, typecheck,
  `lat check`, full check or provider was run.
- Whether the opening scenario has a free field, sufficient cash, or the wellbeing seam that
  makes the owner-hour cap enforced vs advisory (`src/farmbench/tools/registry/perennial-blocks.ts:42-64,89-107`).
- The exact seed-42 noise term (`perennial-blocks.ts:1309-1316`); lot values omit noise.

## Queries used
`rg`/grep: `FROST_CROP_HARDINESS_C|FROST_HARDINESS_PROVISIONAL_CROP_IDS`,
`ROTATION_PATHOGEN_HOST_GROUPS|perennialBlockHealthFactor`,
`winterInjuryStampedField|recordBlockDiseasePressure|recordBlockSkippedYear|perennialBlockAlerts|orchardReplantSuccessorPressure`,
`frostHarvestGateForField`, `perennialBlock|establish_perennial_block|harvest_perennial_block`,
`availableToolsForState|isToolAvailableInPhase`, `applyStructureConditionWrite`,
`perennial:|structures:`. File reads as for the grape audit with `lat.md/crops.md:85-95`.

## Evidence-class summary
| Class | Material claims |
|---|---|
| source-verified | all findings and gate verdicts |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prompt premises only (stale host-group/disease premises) |

## Year-boundary assertions
- Year-keyed care stamps persist and re-alert in the next year.
- Structure condition `-0.5` per 30 days → condition 94, resale ≈94% after 365 days.
- At day 730 the block is still age 2, so no harvest exists; no reset of history, age, condition
  or frost injury was found.
- Skipped-harvest marker is **not** durable without a later harvest (CHERRY-M1).
