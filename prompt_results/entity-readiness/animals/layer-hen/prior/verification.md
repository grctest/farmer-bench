# Verification - layer hen

## Prompt update check

The prompt `prompts/plan-prompt/animals-01-layer-hen.md` was verified against the current tree before this run: every one of its named `src/farmbench/...` paths exists and every named symbol resolves (catalog functions, livestock caps, ration helpers, poultry program, growth/calibration, cull/sale gate, health/disease/welfare, care/routine/predation, observation, tick, ledger, scoring, invariants). No correction was needed.

## What was checked in this pass, and how

- Evidence order: source-first. The entity-relevant design docs were read directly from `lat.md/` (`livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md` sections, `marketing-channels.md`); semantic search and section lookup were unavailable in this checkout (`lat_search`/`lat_locate` returned no results), so direct reads were used as the prompt allows.
- Direct reads/greps of current source: `src/farmbench/catalog/data/animals/animals.json`, `src/farmbench/catalog/animals.ts#parseAnimalCatalog`, `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`HERD_CAPACITY_CAPS`, `HERD_MIN_CAPACITY_CAPS`, `buyLivestock`, `eggHousingPremiumMultiplier` and its call site, ignored-argument list), `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` and its callers, `src/farmbench/engine/housing.ts#eggPremiumMultiplierFor`/`HOUSING_GUIDE_MATRIX`, `src/farmbench/engine/livestock-welfare.ts#herdWelfare`, `src/farmbench/engine/care.ts#CARE_TASK_SPECS`/`careStatus`, `src/farmbench/engine/livestock-ration.ts` (`SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`, `RATION_TRANSITION_DAYS`, `layerFeedIndex`, `heatIntakeFactor`, `HEAT_BANDS`), `src/farmbench/engine/livestock-tick.ts` (heat baseline, manure accrual, mortality), `src/farmbench/engine/livestock-disease.ts#POULTRY_HPAI_ANNUAL_RISK`, `src/farmbench/engine/livestock-reportable.ts` (control zone, depopulation plan), `src/farmbench/engine/calibrated-livestock.ts` (`SPECIES_LIFECYCLE_BASELINES`, `CALIBRATED_DISEASE_RESPONSE.poultryHpai`, `survivorsAfterDays`), `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `src/farmbench/engine/poultry.ts` (incubation, production factor, forced molt), `src/farmbench/engine/labor-system.ts` (hatchery/program Night callers), `src/farmbench/engine/species-husbandry.ts` (`SPECIES_CHORES`, Night pass, egg units), `src/farmbench/tools/livestock/registry-livestock.ts` (`eggLotGrade`, egg lot minting, `remove_manure`), `src/farmbench/tools/registry/markets.ts` (spent-hen payout), `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`, `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup`, `src/farmbench/engine/observe-alerts.ts` (layer heat window, poultry projection), `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`.

## What was NOT checked

- No `bun test`, no full check chain, no live model provider, no dispatcher probe (not authorised).
- No fixed-seed 365-day layer year was executed; Effective/Settled/Repeatable magnitudes (egg premium cents, spent-hen payout, HPAI indemnity once-only, manure persistence across a phase) are source-shaped but unproven at runtime.
- The full non-test `lat.md/` sweep prescribed by the prompt was not completed in this pass; entity-relevant pages were read directly and the rest relied on the embedded section quotes above.

## Reproduce the audit

1. Read the prompt `prompts/plan-prompt/animals-01-layer-hen.md`.
2. Read the same source symbols listed above.
3. Compare each stage document's evidence matrix row-by-row.
4. Treat any "unproven" row as an open technical question, not a pass.

## Evidence classes

source-verified (current code read) - committed-artifact (shipped JSON/doc, e.g. `docs/reference/scripted-year-baseline.json`) - runtime-probed (none) - historical (prompt/changelog note not re-derived).
