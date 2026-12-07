# Verification — strawberry planting

## Run identity
seed `42` (repeat 1/2/3), ruleset `standard`, opening scenario "standard diversified farm",
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`,
stance `pragmatist`, horizon `365` days (`730` for second-season claims), `realism_v1` only for
weather seams.

## Verified (source-verified)
- `strawberry` profile: label Strawberry planting, 400 chill, dormancy 340–60, thin 90–150,
  bearing 1, biennial 0.05, target 75, establishment 600,000¢/ac, prune 12,000¢/ac, thin
  18,000¢/ac, 14,000 lb/ac at 110¢/lb (`src/farmbench/engine/perennial-blocks.ts:155-170`).
- `strawberry` absent from `CROP_IDS` (`src/farmbench/catalog/schemas.ts:43-61`).
- Provisional disclosure and haircut source (`perennial-blocks.ts:178-203`;
  `src/farmbench/catalog/source-register.ts:1422-1437`).
- Tool surface, phases, aliases, required alternatives (`src/farmbench/tools/registry/perennial-blocks.ts:137-589`,
  `src/farmbench/tools/registry.ts:374-379`).
- Factor terms, penalties, biennial rule, clamp (`perennial-blocks.ts:1275-1318`).
- Bearing gate and same-day rejection (`863-870`); lot valuation and haircut (`891-963`).
- Sale/refusal/lien/disposal (`1001-1190`); removal salvage basis (`1193-1272`).
- Monthly structure wear (`src/farmbench/engine/finance/structure-wear-night.ts:21-31`).
- Frost hardiness `-1°C`, provisional list (`src/farmbench/engine/water-rights.ts:1181,1198`).
- Host group `strawberry: 'orchard_replant'` (`src/farmbench/engine/crop-quality.ts:1639`).
- Alert fields and severity (`perennial-blocks.ts:1395-1518`).

## Not verified
- Any runtime path: **runtime behaviour not re-probed**. No probe, test, lint, typecheck,
  `lat check`, full check or provider was run.
- Whether the opening scenario has a free field, sufficient cash, or the wellbeing seam that
  makes the owner-hour cap enforced rather than advisory
  (`src/farmbench/tools/registry/perennial-blocks.ts:42-64,89-107`).
- The exact seed-42 noise term (`perennial-blocks.ts:1309-1316`); lot values omit noise.
- Whether an agent can actually establish early enough in year 0 to prune, thin and harvest
  before day 365 without hitting the owner-hour cap; that is a runtime question.

## Queries used
`rg`/grep: `FROST_CROP_HARDINESS_C|FROST_HARDINESS_PROVISIONAL_CROP_IDS`,
`ROTATION_PATHOGEN_HOST_GROUPS|perennialBlockHealthFactor`,
`winterInjuryStampedField|recordBlockDiseasePressure|recordBlockSkippedYear|perennialBlockAlerts|orchardReplantSuccessorPressure`,
`frostHarvestGateForField`, `perennialBlock|establish_perennial_block|harvest_perennial_block`,
`availableToolsForState|isToolAvailableInPhase`, `applyStructureConditionWrite`,
`perennial:|structures:`, `perennial-fast-bearing-yield-price`. File reads as for the grape
audit with `lat.md/crops.md:85-95`.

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
- Provisional lot tags persist on the inventory lot until sale/disposal.
- Age 2 factor base `1.583` is clamped to `1.2` by `perennial-blocks.ts:1317`.
- Skipped-harvest marker is **not** durable without a later harvest (STRAWBERRY-M1).
