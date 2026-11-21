# Agent readiness (v3) — the ration / FCR farmer

Fresh, source-grounded audit of whether an AI agent whose only edge is feed efficiency can run a coherent 365-day season through FarmBench's public tool surface: phased mixes scored against phase needs, heat-adjusted intake, water sizing, bunk-space discipline, transition penalties, reserve cover, and hazard/mineral management. This is a genuine re-derivation from CURRENT code and fresh seed-1 dispatcher probes. There is no prior `ration-fcr-farmer` audit in v1 or v2; the v3 `swine-pork-farmer` and `forage-hay-enterprise-farmer` folders and the v2 cross-persona record were read for context only.

## Scope

- In scope: four-phase / 365-day clock; public registry/dispatcher; `SPECIES_RATIONS` / `TMR_COMPONENTS`; `evaluateRation`; growth curves and FCR; `thermalBandsForDay` / `heatIntakeFactor` / `sizeWater` / `assessBunkSpace` / `rationSwitchPenalty`; `allocateSequentialShares` and hunger/thirst tiers; `reserveQualityReport` / `reserveCoverageDays` / freeze; `conditionDrift` / `dailyMortality` / BCS; feed hazards, minerals and copper toxicity; forage home-grown feed; NAV.
- Out of scope: breeding, health programmes, grazing rotations, price strategy, farmer home life, succession. Sale paths are examined only where a ration/gain decision reaches them (stage 7).

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `livestock-systems`, `nutrient-herd-detail`, `livestock`, `crops`, `tool-domains`, `tool-catalog`, `observe`-adjacent docs.
2. Checked for related v1/v2 folders and skimmed the v3 `swine-pork-farmer` sibling; every claim below was re-checked against current source.
3. Adopted the persona with `createRun({ seed: '1' })` → `createSession` → `invokeTool` (no live model provider), advancing morning/afternoon/evening plus `end_day` each simulated day, always reading `session.run.state` (the dispatcher swaps the run object).
4. Traced all seven stages for exposed / reachable / functional (real state mutation and settlement), and ran seed-1 probes for orientation, purchase, ordered feed, complete vs incomplete rations, moldy feed, copper toxicity, `mix_tmr`, reserve/growth readouts, a 365-day managed season, and schema discoverability.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. Probe outputs are reported as observations, not citations.

## Fresh bottom line

**The nutrition tech tree is mechanically live and settles real state, but three design defects keep it from being a clean, combative strategy:**

- **Live and verified:** a complete ration scores `outputMultiplier: 1`; an incomplete ration scores `0.45` and cuts gain; bunk crowding, heat intake, phase gaps and switch acidosis all multiply into `discipline.gainMultiplier` in the night tick (`src/farmbench/engine/livestock-husbandry.ts:98-359`, `src/farmbench/engine/livestock-tick.ts:843-863`). A seed-1 probe grew swine 7.00 → 7.83 kg in one day from 37.5 kg consumed feed at FCR 3. Reserve cover, freeze fraction, growth curve and mineral status are readable through tools (`manage_livestock action=reserves|growth_curve`, `get_herd_status`). Forage bales mint ordinary `hay`/`silage` lots that the ration path consumes (`src/farmbench/engine/forage.ts:443-497`).
- **RF-2 (High, NEW): a "complete ration" is self-reported, not physically mixed.** `feedLivestock` scores the caller-declared `components` list but debits only the single `inventoryLotId` (`src/farmbench/tools/livestock/registry-livestock.ts:317-322,433-437`). Probe: declaring all four swine components and feeding 600 kg of cattle-grain left soy-meal, fodder-roots and mineral-mix untouched while returning `rationComplete: true`.
- **RF-3 (High, NEW): the entire ration argument set is undiscoverable to a native tool caller.** `components`, `rationId`, `phase`, `bunkCmPerHead`, `troughSpaces`, `flowLpm`, `moldRisk`, `transitionDays`, `grainLotId` are absent from `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:16`), while generated tools publish closed schemas (`additionalProperties: false`, `src/farmbench/tools/registry.ts:241`). Dispatch is permissive (`validationSchemaFor`, `src/farmbench/tools/registry.ts:214-230`), so guessed args work but schema-trusting callers cannot construct them.
- **RF-4 (Medium, NEW): the nightly feed-hazard trigger is dead for every catalog feed.** `feedHazard` recognizes only four legacy ingredient strings (`src/farmbench/engine/livestock-depth.ts:193-240`), while the tick calls it with a catalog SKU (`src/farmbench/engine/livestock-tick.ts:669-674`), so `feedHazardHealthFactor` and `feedHazardLotNotice` never fire from the live path. Only the hidden `moldRisk` feed arg cuts health (probe: 83 → 75.5).
- **RF-1 (High, still-open): no profitable year.** A managed seed-1 season (40 swine bought, daily water + declared-complete ration, 30 head held at 140 kg) ended at **20,398,845¢ NAV vs 26,586,000¢ opening = −6,187,155¢**. This is the same external-data calibration residual recorded in `lat.md/agent-readiness#Final remediation pass` and the v3 swine sibling; it needs economic data, not arbitrary constants.
- **Observation gap (RF-5) and day-1 attrition (RF-6):** `buildObservation` publishes reserve quantities but no ration score / cover days / hazard warnings (`src/farmbench/engine/observe.ts:189-206,684-724`), and opening herds start with zero water reserve, so buying 20 swine on day 1 left 15 by day 2 before any ration work.

Verdict: feed efficiency is a **real, settled production mechanic** — gain, health, mortality and yield all respond to ration decisions — but the benchmark does not yet expose it cleanly (undiscoverable/half-declarative controls, dead catalog hazard trigger, no pre-shortage observation) and does not reward it economically. Fixing RF-2/RF-3/RF-4/RF-5 is locally implementable; RF-1 requires calibration.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| RF-1 | High | STILL OPEN | Managed seed-1 year −6,187,155¢; no profitability floor; needs external calibration. |
| RF-2 | High | NEW | Ration completeness is caller-declared; only one lot is debited; multi-component mix is not physical. |
| RF-3 | High | NEW | Ration/heat/bunk/water/TMR arguments absent from published tool schemas; permissive dispatch hides the gap. |
| RF-4 | Medium | NEW | `feedHazard` ingredient table never matches a catalog feed SKU; nightly hazard downgrade/notice is dead. |
| RF-5 | Medium | NEW | `HerdObservation` lacks ration score, cover days, hazard/bunk/water warnings; only on-demand tools expose them. |
| RF-6 | Medium | NEW | Day-1 zero water reserve kills ~25% of a newly bought herd before the first feed. |
| RF-7 | Medium | PARTIAL | Water sizing and bunk space only apply when hidden args are guessed; night penalties are flat, not the published curves. |
| RF-8 | Low | NEW | FCR changes time-to-market, not scored efficiency; no gain/kg-feed metric in NAV or observation. |
| RF-9 | Low | NEW | `swine` vs `swine_finish` / `feedlot` vs `beef_feedlot` key divergence across ration, growth and calibration tables. |

Several items are shared residuals with the v3 `swine-pork-farmer` sibling (its SP-2/SP-8/SP-17/SP-19); they are re-derived here with ration-specific probes and citations.

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — herd status, weight/growth view, cover days, care/minerals, opportunity surface |
| [stage-2-mix-design.md](stage-2-mix-design.md) | Mix design — `SPECIES_RATIONS`, `TMR_COMPONENTS`, `evaluateRation`, `mix_tmr`, the declarative-mix defect |
| [stage-3-weather-adjustment.md](stage-3-weather-adjustment.md) | Weather — thermal bands, heat intake, water sizing, freeze, forage cover |
| [stage-4-delivery-discipline.md](stage-4-delivery-discipline.md) | Delivery — sequential shares, hunger/thirst tiers, bunk space, switch penalties, sorting waste |
| [stage-5-growth.md](stage-5-growth.md) | Growth — curves, weight-at-age, FCR-to-gain math, BCS drift |
| [stage-6-hazards.md](stage-6-hazards.md) | Hazards — mold/mycotoxin, copper toxicity, mineral balancing, the dead catalog hazard trigger |
| [stage-7-profit.md](stage-7-profit.md) | Profit — seed-1 365-day NAV result and why nutrition is not yet rewarded |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact file/symbol-level fixes |

## Severity legend

- **High** — blocks a correct or profitable feed-efficiency year, or corrupts a core nutrition/economic mechanic.
- **Medium** — survivable but material: dead mechanic, missing decision information, or uncalibrated outcome.
- **Low** — naming, discoverability or calibration drift with bounded practical impact.
- **STILL OPEN** — reproduced in current code/probes and requiring external data or a product decision. **NEW** — not present as a ration-specific finding in any prior Family audit. **PARTIAL** — a mechanism is wired but only through a narrow, hard-to-discover path.
