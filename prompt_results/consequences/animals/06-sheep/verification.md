# Verification - sheep

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`);
observability `full`; detail `herd`; perturbation `baseline`; difficulty `standard`; stance
`pragmatist`; horizon 365 (730 multi-year). No runtime probe authorized.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/grazing.ts#grazePaddock`, `#restPaddockGrowth`, `#checkRotation`,
  `PARASITE_GAIN_PER_GRAZE_DAY`, `PARASITE_DECAY_PER_REST_DAY`.
- `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`, `#applyCopperPoisoning`,
  `#copperWithdrawalUntilDay`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`, `COPPER_DOSING_PER_HEAD_CAP`.
- `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`, `#fleeceConditionGrade`,
  `#lamenessScoreForHerd`.
- `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`.
- `src/farmbench/engine/livestock-processing.ts#sheepCarcassGrade`, `#sheepCarcassGradeForHerd`.
- `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` and its callers.
- `src/farmbench/engine/predation.ts#predationRisk`, `#assignedGuardianReduction`.
- `src/farmbench/catalog/data/animals/animals.json` `sheep` row (committed-artifact).

## Replay / year-boundary assertions

- Shear year, parasite load, copper stamps/withdrawal, quarantine and mortality debt persist
  across day 365.
- Wool lot ids are year-scoped, so a new year cannot overwrite an old clip.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.
