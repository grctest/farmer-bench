# Findings and fixes — livestock-heat-load farmer

Severity-ranked findings from a source-verified audit of the heat-load operational loop. Every section-4 symbol was opened in source and its callers traced across `src/`, the Night domain passes, the tool registry and fallback-schema generator, the weather generator, and the committed reference-year artifact. Intended fixed-seed dispatcher and weather probes could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available `bun` binary; no live model provider was used. Profit findings rest on `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `heatFertilityFactor` is unreachable: neither `conceptionProbability` caller passes `tMaxC`, so ambient heat never reaches conception. | 5 |
| F-02 | **High** | No heat perception: `buildObservation` / `HerdObservation` expose no tMax, band, intake penalty, condition trend or shelter state; no heat alert or enabling tool. | 1–3, 6 |
| F-03 | **High** | The ≥35 °C thermal-mortality leg is unreachable in a year-0 standard run (tMax ceiling ≈34.6 °C); the two climate-regime appliers also disagree. | 2, 6, 7 |
| F-04 | Medium-High | `shelter` action is undocumented on `manage_livestock`, `shelterKind` is absent from the generated schema (only generic `kind` works), and no cooling/shade tool exists. | 1, 4 |
| F-05 | Medium | Heat warning is a free-text, Night-only, 3-item-capped notice with no `enablingTool`; daytime heat cuts are silent. | 3, 6 |
| F-06 | Medium | No heat hazard trigger precedes damage; `feedHazardTrigger` has no production callers and `conditionScore` is not observed. | 6 |
| F-07 | **Critical** | No fixed seed is profitable and no heat-vs-control counterfactual or driver proves mitigation pays. | 7 |
| F-08 | Info (works) | Thermal bands, shelter relief, heat intake→gain/yield, thermal health/condition, shelter fee mutation, live Night reproduction pass, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — heat fertility is a dead path

- **Evidence:** `conceptionProbability` accepts optional `tMaxC` (`src/farmbench/engine/livestock-ration.ts:411-441`, input at `:415`) and applies `heatFertilityFactor` only when it is defined (`:432-433`; curve at `:712-716`). Both production callers omit it: `advanceReproductionNight` calls `conceptionProbability({ semenSku:'standard', heatDetection:'synchronized' })` (`src/farmbench/engine/advanced-reproduction.ts:204-207`) and `breedLivestock` calls `conceptionProbability({ semenSku, heatDetection, nitrogenTankLevelPct: tankLevel })` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:377-381`). Repo-wide, `heatFertilityFactor` is referenced only inside `livestock-ration.ts`.
- **Effect:** `heatFactor` is always 1; a 38 °C day and a 22 °C day give identical conception odds. The Night pass itself is live (`advanced-reproduction.ts:4` import; `src/farmbench/engine/labor-system.ts:547` call within `runNightDomainPasses`), so this is a dropped input, not an unwired system. Natural service always succeeds regardless of heat (`registry-livestock-husbandry.ts:333-335`). Shade cannot protect the persona's most valuable heat-sensitive outcome — calves.
- **Fix:** In `advanceReproductionNight`, derive the AI-day weather with `weatherForRunDay({ seed, climate: state.climate, yearIndex: protocol.aiYearIndex, day: protocol.aiDay })` and pass the resulting `tMaxC` into `conceptionProbability` (`advanced-reproduction.ts:204`). In `breedLivestock`, resolve `weatherForRunDay` from `state.clock`/`context.seed` and pass `tMaxC` (`registry-livestock-husbandry.ts:377`); never accept a caller-supplied probability. Add a heat term to natural-service success or document AI as the only heat-sensitive route. Add seeded tests asserting lower conception at 37 °C than at 22 °C on both paths.

## F-02 — High — no heat perception or enabling tool

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts:193-210`) and its builder (`:708-748`) contain no weather or heat fields; `buildObservation` has no weather section at all (only soil temperature at `:178,678` and `paused_weather` order text at `:896,915-916,1580`). The herd alert block (`:2028-2052`) covers dairy, calving and a generic `attrition_risk` only. `get_weather_forecast` does expose `tMaxC` (`src/farmbench/tools/registry/observe.ts:412,478`) but is a separate call. Cooling capacity requires `manage_livestock inspect` (`src/farmbench/tools/livestock/registry-livestock.ts:100-102`). [[lat.md/tools#Observations]]
- **Effect:** The agent sees heat damage only after it has happened (lower `healthPct`/`avgWeightKg`) and has no `enablingTool` telling it that `manage_livestock action=shelter` is the response. The prompt's requirement that bands/penalties/tools surface "before heat losses land" is unmet.
- **Fix:** Add `tMaxC`, `thermalBand`, `heatIntakeFactor`, `thermalHealthPenalty`, `conditionScore`/`conditionTrend` and `shelterKind` to `HerdObservation` and populate from the tick's `weatherForRunDay` result. Add `heatAlerts()` to `buildObservation` near `:2028-2052` with `enablingTool`, `tool: 'manage_livestock'` and `action: 'shelter'` when tMax ≥ 32 °C on an open/windbreak herd.

## F-03 — High — mortality band unreachable; regime appliers disagree

- **Evidence:** `thermalBandsForDay` adds mortality only at tMax ≥ 35 °C (`src/farmbench/engine/livestock-ration.ts:795-797`). `climateRegimeForYear` returns `neutral` for year 0 (`src/farmbench/engine/weather.ts:410`), `state.climate` is absent on the canonical opening (`advanceClimateState`, `:554-579`), so `weatherForRunDay`'s fallback (`:956-970`) uses `applyClimateRegime`, where the `heat` case adds +4 °C (`:630-635`) but is never selected. Base tMax = July normal 30 (`:72-88`) + persistent offset ≤3.626 (`:878-900`) + noise <1 (`:119`) ≈ 34.6 °C. Separately, `applyClimateRegimeState` (`:923-945`) uses `temperatureDeltaC` × severity (heat +2.5 × 0.6–1.0), a different rule from `applyClimateRegime`'s flat +4.
- **Effect:** `thermalMortality` is always 0 in the persona's one-year run, so no heat death is ever scored and no avoidance payoff exists. A multi-year persisted heat regime is *milder* than the non-persisted branch, inverting the intended shape.
- **Fix:** Move the mortality threshold into the shipped range (e.g. 32–33 °C), or raise summer normals/regime deltas so fixed seeds cross it; add a seeded assertion for ≥1 mortality-band day/year. Unify `applyClimateRegime` and `applyClimateRegimeState` on one delta×severity rule.

## F-04 — Medium-High — shelter action undiscoverable and schema-incomplete

- **Evidence:** `shelterFollowup` is a real paid mutation (`src/farmbench/tools/livestock/registry-livestock-followups.ts:783-850`) dispatched as `shelter` (`:1061`) through `manageLivestock` (`registry-livestock.ts:69,167`), but the `manage_livestock` tool description (`src/farmbench/tools/livestock/livestock.ts:17`) omits `shelter`. `shelterKind` is absent from `V3_HANDLER_ARG_KEYS` and `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:16-102,115-237`); only the generic `kind` alias (`:75`) validates, and the handler accepts it (`registry-livestock-followups.ts:792`). None of the 339 generated tool entries is a cooling/shade/shelter tool; `shadePct` is in the global `all` key set but unattached. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/tool-catalog#Field and animals]]
- **Effect:** The physics is live but the public surface hides it. An agent sending the natural `{action:'shelter', shelterKind:'barn'}` fails schema validation; one following the advertised action list never tries shelter at all. This blocks the persona's primary mitigation even though it works.
- **Fix:** Advertise `shelter` in the `manage_livestock` description, add `shelterKind`/`shelter_kind` to `V3_HANDLER_ARG_KEYS`, and preferably add a thin `set_shelter` tool with a `{herdId, shelterKind}` schema. Reference it from the heat alert in F-02.

## F-05 — Medium — heat warning is notice-only, Night-only and capped

- **Evidence:** `herdDiscipline` pushes a free-text heat notice (`src/farmbench/engine/livestock-husbandry.ts:326-350`) then caps notices with `notices.slice(0,3)` (`:355`). The tick copies `discipline.notices` into state only under `if (night)` with code `HUSBANDRY_DISCIPLINE` (`src/farmbench/engine/livestock-tick.ts:369-380`); the shelter-success notice `THERMAL_SHELTERED` is also Night-only (`:171-179`).
- **Effect:** Morning/afternoon heat cuts are silent; ration/bunk/parasite notices can crowd the heat notice out; no alert carries `requires`/`enablingTool`. The agent cannot react in the same phase the damage is applied.
- **Fix:** Give heat its own notice code with structured `tMaxC`/multiplier data, remove the Night gate on the copy, and raise or segregate the 3-notice cap. Emit the F-02 observation alert at the threshold crossing.

## F-06 — Medium — no heat hazard trigger precedes damage

- **Evidence:** `feedHazardTrigger` (`src/farmbench/engine/livestock-depth.ts`) has no production callers; the tick's feed-hazard path uses `feedHazard` instead (`src/farmbench/engine/livestock-tick.ts:674-708`). `conditionDrift` is applied in `updateLivestock` (`src/farmbench/engine/livestock.ts:252-260`) from `thermalStress` (`livestock-tick.ts:822-827`), but `conditionScore` is absent from `HerdObservation` (`observe.ts:193-210`). The only reactive alert requires `healthPct < 40` (`observe.ts:2042-2052`). [[lat.md/nutrient-herd-detail#Body condition and hazards]]
- **Effect:** Condition/health drift happens without a heat-specific trigger or leading indicator; the warning appears only after substantial loss.
- **Fix:** Call or delete `feedHazardTrigger`; add `conditionScore`/`conditionTrend` to observation; introduce a `heatHazard` alert with a lead threshold (tMax ≥ 32 °C with open shelter) that precedes the drift and names the shelter action.

## F-07 — Critical — no profitable seed, no heat counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. [[lat.md/validity-evidence#Baselines]] and `README.md:3-7` state fixed costs/yields need external calibration and no profitability floor is enforced. No heat-response lifecycle driver exists in `src/farmbench/runner/lifecycle-drivers.ts`, and no scenario varies heat load alone. F-01 and F-03 remove the two largest revenue-relevant heat payoffs (calves and avoided deaths).
- **Effect:** Even perfect heat play cannot be shown to lift NAV; the persona cannot meet the "turn a profit" goal on any published seed.
- **Fix:** After F-01/F-03 land, add an open-vs-barn (and hot-vs-mild) counterfactual driver asserting NAV ordering and publish its band. Rebalance fixed draws/yields and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates; add NAV reconciliation lines for shelter capital. Verify with `--seed 1` when runtime EIO clears.

## F-08 — Info — verified working, no fix required

- `thermalBandsForDay` → `thermalMortality` / `thermalHealthPenalty` (`livestock-ration.ts:787-813`) called in the live tick (`livestock-tick.ts:75,156`), applied at `:805,822-827,905`.
- `shelterThermalRelief` (`livestock-ration.ts:830-871`) applied through `mitigateThermalLoad` (`:743-771`) in `thermalReserveForHerd` (`livestock-tick.ts:142-190`), with a Night `THERMAL_SHELTERED` notice.
- `heatIntakeFactor` applied through `herdDiscipline` to gain/yield multipliers (`livestock-husbandry.ts:326-350`), consumed at `livestock-tick.ts:857,871,895`.
- `shelter` mutation posts cash and persists `herd.shelterKind` (`registry-livestock-followups.ts:783-850`).
- `advanceReproductionNight` is live in `runNightDomainPasses` (`labor-system.ts:547`) — only its heat input is missing (F-01).
- Live tick path `systems.ts:20,165` → `livestock.ts:297,468` → `advanceHerdForTick`; 1460-tick clock (`clock.ts:20`, `calendar.ts:8`); dual-basis scoring (`scoring.ts#scoreFarmRun`). The "believed-unused dead code" banner at `livestock-tick.ts:1-4` is stale — only `updateLivestockExtended`/`mortalityCheck` are superseded.

## Recommended fix order

1. **F-01** — pass `tMaxC` into both `conceptionProbability` callers so heat can touch fertility (the persona's headline protection becomes real).
2. **F-04 + F-02** — advertise/validate the shelter action and publish tMax, bands, intake penalty, condition and shelter in observation with an enabling alert (the agent can perceive and execute the mitigation).
3. **F-03** — recalibrate the mortality threshold and unify regime appliers so heat losses are physically reachable and consistent.
4. **F-05 + F-06** — turn the heat notice into a structured, same-phase alert and add a leading heat-hazard trigger with `conditionScore` visibility.
5. **F-07** — add the heat-response counterfactual, rebalance economics, enforce a profitability floor, and verify with a fixed-seed run once the environment stops injecting EIO errors.
