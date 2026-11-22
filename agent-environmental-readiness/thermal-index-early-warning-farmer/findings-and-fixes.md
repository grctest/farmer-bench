# Findings and fixes — thermal-index-early-warning farmer

Severity-ranked defects found while tracing the full 365-day thermal early-warning loop, with exact file/symbol/line fixes. Every finding is source-verified; the two runtime-dependent gaps are labelled as such.

## Severity summary

| ID | Severity | Finding | Primary location |
|---|---|---|---|
| F-01 | Critical | The three spec helpers have zero live callers — dead code | `livestock-depth.ts:243,248,253`; `livestock.ts:607,610,616` |
| F-02 | Critical | No index or danger flag reaches observation, alerts, or tool output | `observe.ts:667,936-966` |
| F-03 | Critical | No warning-driven response; shelter is standing state with no trigger | `registry-livestock-followups.ts:783-850`; `livestock-tick.ts:169-177` |
| F-04 | High | Live thermal bands ignore humidity and wind, so THI/wind-chill cannot predict losses | `livestock-ration.ts:787-811` |
| F-05 | High | Danger thresholds and index formulas are arbitrary/uncalibrated | `livestock-depth.ts:243-259` |
| F-06 | Medium | Re-exports and fallback schemas expose inputs only, never the index output | `livestock.ts:600-619`; `input-schema-fallbacks.ts:11,105,253` |
| F-07 | Medium | Only a post-relief notice exists; no pre-loss danger notice or crossing detector | `livestock-tick.ts:169-177` |
| F-08 | Medium | Profit gives no reward for early response; all fixed seeds lose | `docs/reference/scripted-year-baseline.json`; `scoring.ts` |
| F-09 | Medium | Runtime EIO blocks fixed-seed dispatcher/catalog probes | audit environment; `bun` binaries |
| F-10 | Low | Forecast delivers raw weather but no thresholds or canonical index | `tools/registry/observe.ts:412-493` |
| F-11 | Low | Four competing "thermal stress" vocabularies invite dead/duplicate code | `livestock-depth.ts`, `livestock-ration.ts`, `safety-system.ts:33`, `yield.ts:58` |

## F-01 — Critical: the spec helpers are dead code

`heatStressIndex`, `coldStressIndex`, and `stressIsDangerous` are defined in `src/farmbench/engine/livestock-depth.ts:243,248,253` and re-exported in `src/farmbench/engine/livestock.ts:607,610,616` (block `:600-619`). A whole-tree `git grep` across every tracked `.ts` file finds only those six lines — **no call in `src/`, no call in `tests/`, no tick system, tool handler, dispatcher route, or public barrel**. The section-4 gap is confirmed: these helpers have no live tick or tool caller and no agent can benefit from them.

**Fix:** Make them the canonical thermal signal. In `thermalReserveForHerd` (`src/farmbench/engine/livestock-tick.ts:142`), compute `heatStressIndex(runWx.tMaxC, runWx.relativeHumidityPct)` and `coldStressIndex(runWx.tMinC, runWx.windMs)` from the already-available `DailyWeather` (`weather.ts:24-41`), pass them into `thermalBandsForDay` (`livestock-ration.ts:787`), and replace the bare `tMaxC >= 32/35` and `tMinC <= -15/-20` comparisons. Add a unit/integration test that calls the helpers through the tick (not directly), so a future dead-helpers regression fails. [[lat.md/engine-support]]

## F-02 — Critical: no delivery path to the agent

`buildObservation` (`src/farmbench/engine/observe.ts:667`) projects `FieldObservation` (`:172-188`) and `HerdObservation` (`:192-209`); neither has an index or danger field. The alert union (`:936-966`) lists ~35 domain alert functions, none thermal. No tool returns a thermal index, and `get_observation` (`tools/registry/observe.ts:251`) therefore carries nothing the persona can use.

**Fix:** Add a `thermal` view to `Observation` (per-herd `thi`, `windChill`, `heatDanger`, `coldDanger`, `threshold`, `shelterKind`) populated in `buildObservation` from `dailyWeather` (`weather.ts:103`); add a `thermalAlerts()` source to `:936-966`. [[lat.md/tools#Observations]]

## F-03 — Critical: no warning-driven response

`manage_livestock action=shelter` (`registry-livestock-followups.ts:783-850`, mapped at `:1061`, dispatched from `registry-livestock.ts:167-168`) really mutates `herd.shelterKind` and posts a fee — real state mutation. But nothing triggers it from a danger signal, and the only thermal notice (`THERMAL_SHELTERED`, `livestock-tick.ts:169-177`) fires *after* relief is already applied. A warned agent and an unaware agent face the same tool surface with no prompt to act.

**Fix:** Emit a pre-loss alert (F-02) with `enablingTool: manage_livestock` and recommended `action=shelter, shelterKind=…`; optionally add a bounded temporary-shelter seam so a warning books protection for the forecast window rather than permanently changing standing state. [[lat.md/scheduler#Standing night automations]]

## F-04 — High: live thermal bands ignore humidity and wind

`thermalBandsForDay` (`src/farmbench/engine/livestock-ration.ts:787-811`) reads only `tMaxC`/`tMinC`; `mitigateThermalLoad` (`:743-771`) splits heat vs. cold on `tMaxC >= 32`. `DailyWeather` does carry `relativeHumidityPct` (`weather.ts:40`) and `windMs` (`weather.ts:31`), but neither enters herd thermal stress. Consequently a humid moderate day (high THI) or a windy mild day (low wind-chill) causes **no** loss, so even a correctly computed warning would be wrong about the outcome. The guardrail explicitly excludes auditing the mitigation math in depth — the finding is only that the danger signal and the loss signal disagree.

**Fix:** Feed the F-01 index values into the band function so warning and damage share one computation; keep shelter relief as the downstream mitigation. Add a counterfactual test showing an index crossing changes `thermalMortality`. [[lat.md/livestock-systems#Nutrition and growth]]

## F-05 — High: uncalibrated thresholds and crude formulas

`heatStressIndex = round(t + 0.33·RH − 0.7)` and `coldStressIndex = round(t − wind)` (`livestock-depth.ts:243,248`) are linear approximations, not standard THI/wind-chill relations. `stressIsDangerous` hard-codes `> 80` heat / `< 30` cold (`:253-259`) with no derivation, catalog entry, or published band; these cutoffs also disagree with the live bands (e.g. `tMaxC = 34, RH = 50` gives index ≈ 50 → "safe" under 80, yet `thermalBandsForDay` already applies a health penalty at `>= 32`).

**Fix:** Replace both with calibrated formulas, derive the cutoffs from observed `thermalMortality`/`thermalHealthPenalty`, and publish the thresholds as named constants (e.g. `HEAT_DANGER_THI`, `COLD_DANGER_WINDCHILL`) alongside the helpers. Add validity coverage so the constants are evidence-backed rather than arbitrary. [[lat.md/validity#Calibration and performance]]

## F-06 — Medium: exports and fallbacks expose inputs, not the index

`livestock.ts:600-619` re-exports the helpers, but they are absent from the public barrels (`src/farmbench/public/engine-livestock.ts`, `public/engine-production.ts`). `input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME:11`, `ALL_TOOL_ARG_KEYS:105`, `fallbackArgKeysFor`, `toolArgSchema:253`) and `input-schema-fallbacks.json` contain generic input keys (`temperatureC`, `humidityPct`, `windMs`, `weatherRecord`, `stress`, `shelterKind`) but no `heatStressIndex`/`coldStressIndex`/`stressIsDangerous`/`thi`/`danger` output key. Native tool callers can send weather-shaped arguments but cannot receive an index.

**Fix:** Re-export the helpers through `public/engine-livestock.ts`; add a read-only tool whose *output* is the index/flag/threshold and document that output schema, rather than relying on input-key fallback tables which by design cannot deliver data. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/public-api#API surface]]

## F-07 — Medium: no pre-loss danger notice

`THERMAL_SHELTERED` (`livestock-tick.ts:169-177`) is the only thermal notice and requires `relief.relieved` to already be true. There is no crossing detector, no lead time, and no `THERMAL_DANGER_*` code in the result-code vocabulary.

**Fix:** Post a bounded, deduplicated danger notice on threshold crossing (using `uniqueNoticeId` per `core/ids.ts`), classify it via `tool-codes.ts`, and surface it in the morning brief; keep `THERMAL_SHELTERED` as a separate confirmation. [[lat.md/error-model#Tool result codes]]

## F-08 — Medium: profit does not reward early response

`docs/reference/scripted-year-baseline.json`: profitCents −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), `profitable:false` on all three, `harvestedCropLots:1`. Thermal mortality (`0.02/365`, `0.03/365` per head) is real but tiny and silent; no ledger or score field records a warned-vs-ignored outcome, so perfect early warning cannot move NAV.

**Fix:** Make the index drive mortality (F-01/F-04), attribute avoided loss to the response in a bounded seam, and add a seed-locked metamorphic check that warned+sheltered beats unwarned+open. Do not paper over the broader fixed-cost calibration gap with arbitrary constants. [[lat.md/validity-evidence#Baselines]] [[lat.md/scoring#NAV and outcomes]]

## F-09 — Medium: runtime verification blocked by injected EIO

`bun run farmbench --help` and `bun run farmbench catalog check` fail with `Module not found ... EIO` / `CouldntReadCurrentDirectory` because the environment injects `FileSystem.stat`/`Input/output error` on many `src/**` paths and `.git/config`. `/home/opencode/bun` and `/workspace/.tools/bun` both report v1.4.4; `node_modules/.bin/bun` is unreadable. No live model provider was invoked.

**Fix:** Re-run `bun run farmbench catalog check`, `bun run farmbench run --driver scripted_farm_year --seed 1`, and a short seeded `createRun → createSession → invokeTool` probe in a clean environment; add that probe to the audit evidence before promoting any finding from source-verified to runtime-confirmed. This is an environment limitation, not a product defect.

## F-10 — Low: raw forecast but no canonical index or thresholds

`get_weather_forecast` (`tools/registry/observe.ts:412-493`) publishes seven-day `tMinC`/`tMaxC`/`windMs`/`relativeHumidityPct` intervals with confidence bands, so an agent could compute an index — but it must also guess the formula and cutoff, because neither is published anywhere.

**Fix:** Include the canonical index, danger flag, and threshold in the forecast/observation payload, or add a `compute_thermal_risk` read tool so the agent never reimplements the math. [[lat.md/weather#Forecasts]]

## F-11 — Low: four competing thermal vocabularies

The same lens is expressed by dead helper indices (`livestock-depth.ts:243-259`), live `thermalBandsForDay` mortality bands (`livestock-ration.ts:787`), worker-safety `heatInjuryFactor`/`HEAT_STRESS_TEMP_C = 32` (`src/farmbench/engine/safety-system.ts:33,36`), and crop `heatStressFactor` (`src/farmbench/engine/yield.ts:58`, called at `agronomy.ts:896`). Only the last is both exported and called; the others are dead or off-scope for herd warning. This invites duplicate/dead code and confusing results.

**Fix:** Consolidate on one published thermal-risk definition for herd warnings, document that safety and crop heat use separate domain-specific signals, and add an unused-export/dead-helper check so a re-exported helper with no caller is flagged. [[lat.md/architecture#Run lifecycle]]

## Recommended fix order

1. **F-01 + F-04 + F-05 together** — make one canonical, calibrated index the live thermal danger signal; otherwise every later delivery/response fix propagates a wrong number.
2. **F-02 + F-07** — project the index, flag, threshold, and pre-loss notice into `buildObservation`/alerts so the agent can see the warning in time.
3. **F-03** — wire the alert's `enablingTool` to `manage_livestock action=shelter` and verify the mutation reduces loss before damage lands.
4. **F-06 + F-10** — expose the helpers and their output through public barrels, fallback docs, and a read tool so native tool callers receive rather than merely send index data.
5. **F-08** — add a warned-vs-ignored metamorphic profit check and reference scenario; address fixed-cost calibration as a separate, externally-sourced task.
6. **F-09** — re-run seeded runtime probes in a clean environment and upgrade findings to runtime-confirmed.
7. **F-11** — consolidate the thermal vocabulary and add a dead-helper guard to prevent recurrence.
