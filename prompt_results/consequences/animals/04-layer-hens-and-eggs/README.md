# Layer hens and eggs consequence audit

**Overall verdict: Partially functional.** Feed/water neglect, litter decay, floor-egg degradation, disease, collection, egg-lot grading, cold-chain aging, depopulation and settlement are wired to persisted state. Two egg-specific seams remain incomplete (warm cold-chain storage is unreachable because no egg-lot writer stamps `holdingTempC`, and floor-egg aging ignores actual coop temperature), alongside shared defects.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` for determinism claims) |
| Ruleset | `standard` as requested; single shipped mode based on the former `realism_v1` physics (`README.md` §Rulesets). The natural poultry HPAI draw is enabled by the tick (`poultryHpaiDrawEnabled: true`, `src/farmbench/engine/livestock-tick.ts:1135`). |
| Opening scenario | `buildStartingState`: `H-001`, 60 layers at 126 days, **zero feed and water reserve** (`src/farmbench/engine/scenario.ts#LIVESTOCK`) |
| Observability / detail | `full` / `herd` as requested; shipped `resolveRunConfig` resolves `individual`; above the sentinel cap per-bird claims are bounded (`FULL_INDIVIDUAL_TABLE_CAP`, `SENTINEL_SAMPLE_CAP`) |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days (730 for molt/lay-cycle and year-boundary) |
| Runtime | **Not re-probed**; all claims source-verified or committed-artifact. |

## Evidence classes

source-verified / committed-artifact / historical / runtime-probed (none here). An advisory projection is not an egg-lot settlement.

## Technical support result

Supported with gaps. The opening flock is live and accumulates product units each tick from `productUnitsPerHead` (`src/farmbench/engine/livestock-tick-helpers.ts:542-551`). Eggs are collected either by `manage_livestock action=collect` or the paid `collect_eggs` species chore, which books a graded, origin-stamped lot (`src/farmbench/engine/species-husbandry.ts#performSpeciesChore:346-444`). Night passes decay litter, age floor eggs, apply broodiness suppression and step stored egg grade (`advanceSpeciesChoresNight:928-1072`). Disease, HPAI, standstill and depopulation share the cattle paths.

## Economic result

Not verifiable from source alone. Egg value depends on shell/housing multipliers, lot grade and volume; a season's profitability requires a runtime run.

## Coverage caveats

- Only `lat.md/*.md` (excluding tests/cache), root `README.md` and `CHANGELOG.md` were used as design evidence; `plans/`/`deferred/` were not treated as truth.
- Prior `prompt_results/` text was used only as a historical lead.
- The opening flock starts with no reserves, so a "baseline" requires an immediate feed and water purchase; the first unfed Night already costs health through `updateLivestock`'s starvation branch.
- No tests, lint, typecheck, `lat check` or providers were run.
