# Findings and fixes — livestock-heat-load farmer

Original source-verified audit of the current tree (no live model provider used). Read-only Node probes confirmed weather thresholds, observation fields, tool registry (447 entries) and NAV/reference values. Severity is relative to the agentic heat-resilience loop.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| H-01 | High | No heat-load NAV counterfactual/driver; no heat-specific profitability evidence (seed 1 still unprofitable). | 7 |
| H-02 | High | No proactive heat alert with an enabling tool; heat perception is observation-only. | 1, 6 |
| H-03 | Medium-High | `manage_livestock` does not advertise the `shelter` action that actually mutates state. | 1, 4 |
| H-04 | Medium | Husbandry heat notices are Night-only and 3-item capped with no enabling tool. | 3, 6 |
| H-05 | Medium | Heat deaths never re-price `herd.valueCents`, so avoided losses do not reach the livestock NAV bucket. | 7 |
| H-06 | Low | The two climate appliers use different heat rules, so persisted vs per-year heat regimes disagree. | 2 |

## H-01 — High — no heat-load profit counterfactual

- **Evidence:** `ENVIRONMENTAL_LENSES = ['structure_condition','soil_fertility','compaction_stone','standing','honey_grade']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12`); `environmentalLensCounterfactual` only prices those lenses (`:98-124`). `heat_dome_response` only sets `runConfig.shockFrequencyMultiplier = 2` (`src/farmbench/runner/lifecycle-drivers.ts:207-212,694-698`). `docs/reference/scripted-year-baseline.json:14-45` profitCents −470,673 / +883,993 / +1,511,275.
- **Why it blocks:** the persona must “turn a profit” through heat mitigation, but no published arm varies cooling and no band asserts mitigated NAV > unmitigated NAV; seed 1 cannot clear the floor.
- **Fix:** add a `heat_load` lens (careful = barn/shelter shelterKind + breed on cool days; control = open) to `ENVIRONMENTAL_LENSES`, publish a `DRIVER_BAND`, and assert strict NAV ordering on seeds 1–3.

## H-02 — High — no heat alert with an enabling tool

- **Evidence:** the per-herd alert loop in `src/farmbench/engine/observe-alerts.ts:921-979` emits freeze/newborn/dairy alerts only; the only heat alert is crop flowering heat (`:848`). Heat data is present in `HerdObservation` (`observe.ts:194-262`, built at `observe-views.ts:1347-1365`) but produces no `AlertObservation`.
- **Why it blocks:** a text-only agent polling alerts gets no signal that hot conditions are coming; it must proactively parse `weather.tMaxC` and know the 32/35 °C bands.
- **Fix:** add `heatAlerts()` to `buildObservation` using ` thi >= HEAT_DANGER_THI` or tMax ≥32 °C, with `enablingTool: 'manage_livestock'` and an `action: 'shelter'` hint; fire before Night settlement.

## H-03 — Medium-High — shelter action is undiscoverable

- **Evidence:** `src/farmbench/tools/livestock/livestock.ts#manageLivestock` description lists 16 actions but not `shelter`; the real handler is `registry-livestock-followups.ts#shelterFollowup:783-850` dispatched via the follow-up table at `:1061`. `input-schema-fallbacks.json` does contain `shelterKind` for `manage_livestock`, so the argument is expressible.
- **Why it blocks:** an agent following the advertised action list never deploys shade; one guessing correctly must also guess `shelterKind`.
- **Fix:** advertise `shelter` with its kinds/fees in the tool description; add a dedicated typed `set_shelter` tool referenced by the new heat alert.

## H-04 — Medium — heat notices are late and capped

- **Evidence:** heat-intake text is pushed in `livestock-husbandry.ts:403-407`; `herdDiscipline` returns `notices.slice(0,3)` (`:417`); `livestock-tick.ts:564-575` copies discipline notices only under `if (night)` with code `HUSBANDRY_DISCIPLINE`.
- **Why it blocks:** daytime intake cuts are silent, heat can be crowded out by ration/parasite notices, and no notice names the mitigation.
- **Fix:** emit a structured `HEAT_INTAKE_CUT` notice in all phases with a dedicated code, remove the three-item cap or segregate heat, and add a `noticeEnablingTool` case.

## H-05 — Medium — head loss does not move NAV

- **Evidence:** `src/farmbench/engine/scoring.ts:392-393` sums `herd.valueCents`; no `valueCents` field is rewritten in `livestock.ts`/`livestock-tick.ts` when mortality reduces `head` (`livestock-tick-helpers.ts:437-449`). `computeDetailedNav`'s head lines redistribute the *same* `herd.valueCents` (`zone-observability.ts:302-357`).
- **Why it blocks:** avoided heat deaths do not appear as a NAV gain; only downstream milk/product revenue moves cash.
- **Fix:** scale `herd.valueCents` by `head/priorHead` in `updateLivestock` and add a non-negative monotone-value invariant.

## H-06 — Low — inconsistent climate appliers

- **Evidence:** `applyClimateRegime` heat case adds a flat +4 °C (`weather.ts:1011-1014`); `applyClimateRegimeState` uses `temperatureDeltaC × severity` plus a summer heat spike (`weather.ts:1401-1454`). `weatherForRunDay` selects between them based on `state.climate` (`:1473-1489`).
- **Why it blocks:** a persisted multi-year heat regime can be milder than the per-year branch, weakening any cross-year mitigation comparison.
- **Fix:** unify on one delta×severity rule and add a seeded monotonicity test.

## Resolved since the prior audit

- **Heat fertility dead path (old F-01):** `tMaxC` is now passed by all three conception callers — AI `registry-livestock-husbandry.ts:377-391`, natural service `:470-497`, Night AI `advanced-reproduction.ts:210-220`.
- **Mortality band unreachable (old F-03):** seeded probe found 3–7 days ≥35 °C (max 41 °C) from the live `weatherForRunDay` path.
- **No heat perception (old F-02):** `buildObservation` now publishes weather and per-herd `thi`/`heatDanger`/`conditionScore` (`observe-views.ts:1347-1365`); residual alert gap is H-02.
- **Shelter schema-incomplete (old F-04):** `shelterKind` now appears in the generated tool schema; residual discoverability gap is H-03.
- **No profitable seed (old F-07):** seeds 2–3 are profitable in the committed reference; residual counterfactual gap is H-01.
- `feedHazardTrigger`/`thermallyStressed` warnings, `THERMAL_SHELTERED` notice and the 1460-tick dual-basis scoring path are all present in current source.

## Recommended fix order

1. H-01 — add the heat-load lens/driver and publish a mitigated-vs-control NAV band.
2. H-02 + H-03 — add the proactive heat alert and advertise the shelter action so the lever is usable.
3. H-05 — price head loss into NAV so the counterfactual has a clean signal.
4. H-04 — make heat notices timely and actionable.
5. H-06 — unify regime physics for multi-year consistency.
