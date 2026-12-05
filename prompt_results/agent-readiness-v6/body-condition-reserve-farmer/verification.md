# 66 — Verification (body-condition reserve farmer)

## Method / constraints

Full prompt (86 lines) + §1 lat focus (`nutrient-herd-detail` Body condition/
Reserves, `livestock-systems` Nutrition/Disease, `livestock` Herds/Detail,
`crops` forage via source+lat citations, `community-welfare` animal care via
lat headings/source, `finance`, `tool-*`, `state-seams`, `invariants`,
`simulation`, `scoring`) + README/CHANGELOG. §1-named
`agent-readiness.md` etc. absent from `lat.md/` listing (source-verified).
`lat locate` tried repeatedly: all "No sections matching query" — direct
reads used. **No bash**, no tests/lint/typecheck/`lat check`/providers;
runtime not re-probed; writes only under
`prompt_results/agent-readiness-v6/body-condition-reserve-farmer/`.

## Shared trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
`availableToolsForState` (livestock prerequisite/`available` gates) →
`normalizeToolArgKeys` → `validateToolArgs` → `invokeToolCore`
(state committed `dispatcher.ts:1743`) → handlers (`manage_livestock` layered
dispatch: core → followups → husbandry → depth,
`registry-livestock.ts:375-399`; `track_condition`; `manage_water`;
`manage_forage`) → engine (`livestock-tick`, `livestock-reserves`,
`livestock-depth`, `forage`) → Night (`createLivestockSystem`
`systems.ts:183`; forage via `labor-system.ts:833`) → observation
(`buildObservation`, `herdStatus`) → ledger (feed consumption, sale
proceeds) → scoring NAV → invariants (`assertLivestock`
`invariants-livestock.ts:299`, `assertForageState` `invariants-extra.ts:1449`,
both called from hub `invariants.ts:153,187`).

## Symbol checklist (source-verified)

Exists with live callers unless noted dead:
`livestockToolEntries` (`tools/livestock/livestock.ts:82`),
`animalCareToolEntries` incl. `track_condition` (`animal-care.ts:849`),
`foundationToolEntries`/`get_herd_status` (`foundation.ts:135,1006`),
`forageToolEntries` (`registry-work-order-forage.ts:34`),
`bodyConditionScore/bcsTrend/nextBcsHistory` (`livestock-depth.ts`, callers
tick-helpers:290, tick:1671, herd-work:362),
`conditionScoreFromHealth` (`livestock-reserves.ts:126`, callers
tick-helpers/processing/advanced-reproduction/herd-work),
`herdSufficiency` (`tick-helpers.ts:236`, caller tick:1461),
`reserveCoverageDays(/ForHerd)/reserveQualityReport/NOMINAL_FEED_VALUE_CENTS_PER_KG/
allocateSequentialShares/hungerTierForShare/thirstTierForShare/waterFreezeFraction`
(`livestock-reserves.ts` — last four tier helpers: **no live caller**, 66-M1),
`conditionDrift/dailyMortality` (callers `livestock.ts:311`, `tick-helpers:426`),
`settleMortality/advanceHerdForTick/updateLivestock/createLivestockSystem`
(tick chain), `setForageBudget/forageCoverDays/forageAlerts/advanceForageNight`
(`forage.ts`, callers forage tool + labor-system:833 + observe-views),
`topUpWinterReserve` (`livestock-nutrition.ts:1032`, caller tick:1327),
`reserveAlerts` (`livestock-reserves.ts:764`, caller `observe-alerts.ts:3065`),
`buildObservation/postLedgerEntry/scoreFarmRun/assertStateInvariants/
assertLivestock/assertForageState` — all traced in stage docs.
New symbols confirmed: `WELFARE_MINIMUM_STANDARD=50`
(`livestock-constants.ts:7`, re-exported welfare.ts:24),
`procedureAdjustedSaleCents` (`livestock-sale-gate.ts:145`, callers
sell paths `registry-livestock.ts:2480,2645`).

## Resolved-guard re-checks

- **BC-01 resolved — confirmed:** `feed_livestock` absent from all `src/`
  (grep no files); alerts name `manage_livestock`/`manage_water`/
  `give_colostrum`/`get_observation` (`livestock-reserves.ts:799-819`,
  `foundation.ts:464-518`).
- **BC-02 still open — confirmed:** no tier/affected fields in standard
  `herdStatus`; `herdDetailNutritionStatus`/`nutritionShareAlerts` dead.
- **BC-03 still open in part — confirmed with narrowed scope:** settlement
  outlets pass conditionScore (listed in 07); residual is quotes.ts
  read-only quotes + auction factor divergence. Reported as 66-M4 residual,
  explicitly **not** as "no factor reaches cull value" globally.

## Limits

Schema-fallback JSON minified (grep overflow) — `manage_livestock`
provider schema parity for action-specific keys (quantityKg, quantityL,
mode, targetHeadDays) not fully grep-verifiable; handlers read them
(source-verified). Mortality/profit magnitudes are source-derived
directions, not runtime-probed. Future probe would record seed 1,
single realism_v1 ruleset, herd detail `herd` vs cohort/individual read
explicitly — not executed here.
