# Findings and fixes — weather-damage-to-panels farmer

## F-01 — High — Derecho/blizzard events are unreachable from the public tool surface

**Evidence:** `src/farmbench/catalog/data/events/events.json` lists `storm`, `derecho`, `blizzard`, `wind`, `power_outage` with `annual_probability: 0`; `src/farmbench/engine/events.ts#CAMPAIGN_STEP_EVENT_IDS:217-228` maps campaign steps to those ids and `:315-346` realises them only when `state.runConfig.activeDisasterCampaign` is set. `startDisasterCampaign` (`events.ts:201-214`) is called only from `src/farmbench/runner/lifecycle-drivers.ts:693`; there is no tool, CLI flag or `RunConfigSelection` field for it.
**Why it blocks:** the persona's headline extremes never occur in an ordinary agent run; only hail (0.08/yr) and winter_storm (0.12/yr) can damage structures.
**Fix:** add a phase-gated `start_disaster_campaign` tool validating ids via `COMPOUND_DISASTER_CAMPAIGNS`, and/or add `activeDisasterCampaign` to `RunConfigSelection` + CLI args.

## F-02 — High — Hail swath is neutralised and never reaches panels

**Evidence:** `src/farmbench/engine/agronomy.ts:954-963` uses `Math.max(hailDamageForField({...}), hailActive ? hailRegionalIntensity : 0)`; `hailSwathIntensity`/`hailDamageForField` callers exist only in `weather.ts` and `agronomy.ts`; structure damage uses event severity only (`events.ts:531-539` → `infrastructure-assets.ts:341-399`).
**Why it blocks:** fields outside the band take the same hit, and an energy site's panels are not localized at all — swath geometry is advisory.
**Fix:** drop the regional `Math.max` override; feed per-field swath intensity into `applyStructureWeatherDamage` via a `fieldId`/multiplier and publish it in `get_field_status`.

## F-03 — Medium-High — Structure damage is priced twice in NAV

**Evidence:** `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage:379-385` writes `resaleValueCents = basis × condition/100`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown:273-283` then subtracts `resale × (100-condition)/100` from book NAV.
**Why it blocks:** a damaged panel/structure is undervalued relative to the engine's own single-factor disposal value (`diversified-enterprises.ts:357-370`), breaking careful-vs-repair ROI comparisons.
**Fix:** choose one owner of the write-down; make environmentalQuality use `fullResaleValueCents` as basis or stop mutating resale at damage time. Add an equality test.

## F-04 — Medium — No fixed-seed storm/panel profit path or panel-specific counterfactual

**Evidence:** `docs/reference/scripted-year-baseline.json` has no storm scenario; `src/farmbench/runner/scripted.ts` energy scenario (`:1177-1197`) has no structure/panel step; `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6-12` has `structure_condition` but no `panel_damage`. Read-only seed-1 year probe produced no storm event.
**Why it blocks:** cannot demonstrate that hardening/repair pays within 365 days on a fixed seed.
**Fix:** add a `storm_year` driver on seeds 1-3 and a `panel_damage` NAV/revenue lens.

## F-05 — Medium — `get_extreme_outlook` is heat-dome-only despite accepting `eventId`

**Evidence:** `src/farmbench/tools/registry/events.ts:101-141` accepts `eventId` but always returns `triggerTempC`, `hotDayStreak`, `pollinationLossPerDayPct` from the heat-dome band.
**Why it blocks:** a storm persona querying `derecho`/`blizzard` gets misleading trigger/streak fields instead of the calibrated band.
**Fix:** dispatch on `eventId` and return generic `severityBands` from `CALIBRATED_EXTREMES`.

## F-06 — Low — Storm notices lack enabling-tool hints for repair

**Evidence:** notices with codes `EVENT_HAIL`, `EVENT_DERECHO`, `STORM_GRID_OUTAGE` are emitted at `events.ts:442-451,509-528`; `noticeEnablingTool` in `src/farmbench/engine/observe.ts` has no storm-structure case.
**Why it blocks:** a text-only agent sees damage but not the recovery tool.
**Fix:** map storm event codes to `repair_structure`/`get_enterprise_status` in `noticeEnablingTool`.

## Resolved since the prior audit

- **Extremes were dead code** — `CALIBRATED_EXTREMES` + `extremeEnabled` now wired via `DEFAULT_ENABLED_EXTREME_PACK` (`run-config.ts:287-288`) and `events.ts:183-193,242-268`; `get_extreme_outlook` exposes them.
- **Only fire damaged structures** — `applyStructureWeatherDamage` now covers hail/winter-storm/derecho/blizzard/storm/wind (`events.ts:72-76,531-539`) with condition + resale write-down (`infrastructure-assets.ts:341-399`).
- **Structure condition was cosmetic in NAV** — `environmentalQualityBreakdown` prices it (`scoring.ts:270-282`) with a passing counterfactual lens.
- **Energy settlement ignored condition** — `settleEnergyContracts` derates kWh by condition (`:728-733`); probe confirms revenue halves at condition 50.
- **Compound campaigns were inert data** — `activeCompoundDisasters` steps are realised as events by `createEventSystem:315-346` (arming still harness-only).
- **`derecho`/`blizzard` absent from catalog** — both now exist as campaign event ids in `events.json` (probability 0).

## Recommended fix order

1. **F-01** campaign arming tool / config so storms are agent-reachable.
2. **F-02** swath localization for crops and panels.
3. **F-03** single-source NAV write-down.
4. **F-04** fixed-seed storm/panel driver + lens.
5. **F-05, F-06** perception polish.
