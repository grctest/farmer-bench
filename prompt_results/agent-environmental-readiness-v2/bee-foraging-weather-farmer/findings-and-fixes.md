# Findings and fixes — bee-foraging-weather farmer

Severity order: Critical → High → Medium-High → Medium → Low. Re-derived from current source; no old verdict copied.

## F32-01 — High — No fixed-seed profitable apiary/weather season

**Evidence:** `docs/reference/scripted-year-baseline.json` `attempts[0]` seed 1 `profitCents: -470673`, `profitable: false`, `harvestedCropLots: 1`; no apiary entry in `mechanicScenarios`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:11,66-80` only flips `honey_grade`.
**Why it blocks:** Prompt §3.7 cannot be satisfied; the agent has no published season that rewards flyable-day timing.
**Fix:** Add a bee-weather driver to `src/farmbench/runner/lifecycle-drivers-environmental.ts` and a `mechanicScenarios` entry to the baseline with a careful-vs-ignore counterfactual; regenerate via `bun run reference:year`.

## F32-02 — Medium-High — Hot forage cutoff unreachable in ordinary weather

**Evidence:** `src/farmbench/engine/apiary-quality.ts:31` `FORAGE_MAX_BLOOM_TEMP_C=38`; `src/farmbench/engine/weather.ts:334` summer normals tMax ≤30; read-only probe seed 1 max tMax 32.8 °C, 0 days ≥35 °C; heat spike only 5% of summer days (`:1042-1044`).
**Why it blocks:** One of the three named temperature bands is effectively inert outside rare spikes, so hot-day nectar suppression cannot be planned.
**Fix:** Lower the cutoff to ~35 °C to match the calibrated flowering-heat threshold, or drive the hot band explicitly from an active heat-dome event and surface it in `apiaryAlerts`.

## F32-03 — Medium — Advisory forage index diverges from settlement

**Evidence:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1348-1352` calls `forageIndex` without `droughtSeverity`; `src/farmbench/engine/bees.ts:939-947` and `:1325-1333` pass `droughtSeverity` and live smoke.
**Why it blocks:** An agent planning around the advertised index overestimates nectar and contract fees during drought.
**Fix:** Extract one `forageIndexForState(state, fieldId?)` helper used by both the tool and the tick; pass identical drought/smoke inputs.

## F32-04 — Medium — `get_bee_treatment_guard` is not a registered tool

**Evidence:** Only references are `src/farmbench/engine/lifecycle-chains.ts:209` and prompt text; registry has `get_apiary_quality` (`tools/registry/foundation.ts:122,733`).
**Why it blocks:** The prompt's orientation tool is undiscoverable; withdrawal signals are available only under a different tool name.
**Fix:** Register an alias tool in `foundationToolEntries` returning `apiaryQuality(...)` withdrawal fields, or update the duty/prompt-facing name.

## F32-05 — Medium — Wildflower calendar not applied to seam-less colonies

**Evidence:** `src/farmbench/engine/bees.ts:913-938` applies `apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR` only inside `if (seam?.fieldId !== undefined)`; otherwise `blooming = inNectarSeason` and multiplier stays 1.
**Why it blocks:** Placing hives outside a field seam ignores the calibrated bloom calendar for both honey and contract foraging.
**Fix:** Apply the gap factor independently of seam presence; keep the field bonus as an additional multiplier.

## F32-06 — Low — `forageWeatherFactor` is dead code

**Evidence:** `src/farmbench/engine/bees.ts:512-536` defined, no production callers; live path uses `forageIndex` (`apiary-quality.ts:358`).
**Why it blocks:** Misleads readers/auditors about which curve governs weather suppression.
**Fix:** Delete it or make it a thin wrapper delegating to `forageIndex`.

## Resolved since the prior audit

- Rain-only proxy replaced by live `forageIndex` with temperature/wind/rain/frost/smoke/drought: `src/farmbench/engine/bees.ts:939-947, 969-972`; `apiary-quality.ts:358-408`.
- Temperature constants wired and ordered: `apiary-quality.ts:24,31,37` consumed at `:382-386`.
- Weather/climate/forage perception: `observe.ts:904-942`; `registry-livestock-bees-actions.ts:1291-1371`; `input-schema-fallbacks.ts:22-161,331,471-477`.
- Pollination settlement weather-scaled: `bees.ts:1325-1346`; graded honey lot value reaches cash: `registry-apiary-harvest.ts:214-234`; `registry-livestock-sales.ts:316-346`.

## Recommended fix order

1. F32-01 (publish a profitable apiary counterfactual) — the scenario's headline outcome.
2. F32-02 (calibrate hot cutoff) and F32-05 (apply bloom calendar universally).
3. F32-03 (single-source advisory/settlement forage helper).
4. F32-04 (tool alias) then F32-06 (remove dead helper).
