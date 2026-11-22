# Findings and fixes — smoke-lightning work-window farmer

Severity-ranked findings from a source-verified audit of the work-window operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` / `Input/output error` on many `src/**` files and on the `bun` binaries (and the package script's `bun` is not on `PATH`); no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Consolidated `assessWorkWindow` verdict is advisory-only: no spray, harvest, crew, safety or scheduler gate consumes it. | 2–4, 6 |
| F-02 | **Critical** | `workWindow` seam is opt-in and never enabled by any run, scenario or driver; default years have no smoke/lightning day. | 1, 2, 5, 7 |
| F-03 | **Critical** | All fixed seeds lose ~$49k–$56k and no work-window scenario exists; window play cannot move NAV. | 7 |
| F-04 | **High** | Night cache writes the just-finished day while morning reads it as today (off-by-one). | 5 |
| F-05 | **High** | Enable uses literal seed `'farmbench'`, night uses the run seed; `yearIndex` is ignored by the RNG address. | 2, 5 |
| F-06 | Medium-High | Orientation is blind: no window field in `Observation`/`FieldObservation`, read omits raw flags, alerts have no enabling tool. | 1, 3, 4 |
| F-07 | Medium-High | `manage_work_windows` is cut from the 200-name text prompt slice (order 108 ≈ rank 303/398). | 1 |
| F-08 | Medium | Resume gates cannot express smoke/lightning; `windowOpen` is only the due date; no nightly auto-resume; observed conditions are caller-supplied. | 6 |
| F-09 | Medium | Dead/duplicate mechanics and stale docs: `restartDelayHours` unread, two weather channels, two contradictory baseline sentences, stale `autoResumeDecision` claim. | all |
| F-10 | Info (works) | Seeded flag generation, real per-day consolidation, registry/tool reachability, nightly wiring for both farm shapes, observation alerts, focused tests, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — the verdict gates nothing

- **Evidence:** `assessWorkWindow` (`src/farmbench/engine/work-windows.ts:101-138`) has exactly one production caller — the `manage_work_windows action=read` handler at `src/farmbench/tools/registry/work-windows.ts:44`. No smoke/lightning reference exists in `src/farmbench/tools/registry-work-orders.ts`, `registry-work-order-harvest.ts`, `engine/scheduler/**`, `engine/agronomy.ts`, `engine/crop-operations.ts` or `engine/safety.ts`. `createSprayWorkOrder` (`registry-work-orders.ts:883,1115`) calls `applySprayLabelChecks`, which reads `dailyWeather` wind/rain (`work-order-label-checks.ts:105-116,276-285`) and blocks only on `PHI`/`REI`/`PLANT_BACK`/`BUFFER` (`:219-231`); `createHarvestWorkOrder` blocks on maturity/`trafficable` and only warns on frost (`registry-work-order-harvest.ts:60-80,210-230`). [[lat.md/tool-domains#Work-order tools]]
- **Effect:** a smoke index of 55+ or a lightning day changes a status string and an alert, but never refuses or delays a spray, harvest or crew order. The persona's edge is inert even after opting in.
- **Fix:** call `assessWorkWindow(state, field.trafficable)` inside `createSprayWorkOrder`, `createHarvestWorkOrder` and the crew activation path; return a domain rejection with new canonical codes `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` in `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, carrying `windows`, field id and `enablingTool` in `data`. Provide a documented override mirroring `frostOverride` (`registry-work-order-harvest.ts:210-230`) and apply it in `standard`, not just realism. Add seeded tests that a closed verdict refuses each operation type and an open verdict re-allows it.

## F-02 — Critical — seam off by default in every run

- **Evidence:** `enableWorkWindows` (`src/farmbench/engine/work-windows.ts:69-84`) is called only by the tool (`tools/registry/work-windows.ts:32-37`) and `tests/unit/engine/work-windows.test.ts`. No caller in `src/farmbench/{runner,season,cli}`, `engine/facade.ts#createRun`, `engine/run-config.ts` or `engine/state/opening-scenarios.ts`. With no seam, `assessWorkWindow` hard-codes smoke 0 / lightning false (`:105-107`) and `workWindowAlerts` returns `[]` (`:147-148`) — a behaviour the test at `tests/unit/engine/work-windows.test.ts:39-45` asserts as neutral.
- **Effect:** a default `--seed 1` 365-day year contains zero smoke or lightning days; the agent cannot even perceive the phenomenon it is meant to manage.
- **Fix:** enable the seam at run creation behind an explicit documented option (e.g. `resolveRunConfig` → `createRun`, or a scenario flag in `runner/scenario-library.ts#SCENARIOS`), and keep `"absent = neutral"` only for legacy hash comparability with an explicit `enabled:false` in observations. Add a fixed-seed assertion that the enabled year contains ≥1 smoke-restricted and ≥1 lightning day.

## F-03 — Critical — no profitable seed, no scenario, no score consequence

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, `profitable:false` on all, one harvested lot. `scripts/check-reference-year.ts:40-49` checks recorded-vs-recomputed values but no profitability floor. No work-window references in `src/farmbench/{runner,season}`; `runner/lifecycle-drivers.ts#DRIVER_BANDS` and `runner/scenario-library.ts#SCENARIOS` have no work-window scenario.
- **Effect:** even a perfectly executed window strategy leaves NAV unchanged because no window effect reaches `engine/yield.ts`, `engine/safety.ts`, the ledger or `engine/scoring.ts#scoreFarmRun`. [[lat.md/validity-evidence#Baselines]]
- **Fix:** after F-01/F-02 land, publish a priced consequence (unsafe-work penalty or smoke-driven yield factor routed through `market-sale-paths.ts#qualityAdjustedPriceCents`), add a `work_window_response` lifecycle driver with a published band, and assert a window-aware agent beats a naive one on seed 1. Rebalance fixed costs/yield and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates. Reconcile the stale "profitable on one of the three seeds" sentence in `lat.md/validity-evidence.md#Baselines`.

## F-04 — High — night cache is one day stale

- **Evidence:** `runTick` advances the clock before systems (`src/farmbench/engine/tick.ts:85,89`) and `createLaborSystem` passes `context.completedClock` (`src/farmbench/engine/labor-system.ts:567`) into `runNightDomainPasses`, which calls `advanceWorkWindowNight(next, clock, seed)` at `:553`. `advanceWorkWindowNight` stamps `clock.day` (`engine/work-windows.ts:93`). The test at `tests/unit/engine/work-windows.test.ts:48-53` passes `state.clock` directly, so it encodes the lag.
- **Effect:** at morning of day N+1 the cached `today.day` is N, so `assessWorkWindow` and `workWindowAlerts` describe yesterday's smoke/lightning. Restrictions trail the season.
- **Fix:** cache for the next day — either call `advanceWorkWindowNight` with `{ ...clock, day: clock.day + 1 }` (calendar-safe via `src/farmbench/core/calendar.ts`) or use the live `state.clock` for this pass; update the test to assert the next morning's day and add a 5-day alert sequence test. [[lat.md/simulation#Tick ordering]]

## F-05 — High — mixed seeds and ignored year index

- **Evidence:** `enableWorkWindows` calls `workWindowForDay('farmbench', ...)` with a hard-coded literal (`src/farmbench/engine/work-windows.ts:77`); `advanceWorkWindowNight` uses the run seed received from `labor-system.ts:568-569,553` (`:90-93`). `workWindowForDay(seed, yearIndex, day)` uses only `seed` and `day` in `uniform`/`bernoulli` (`:45-58`); `yearIndex` appears solely in the returned record (`:60`).
- **Effect:** with `--seed 1`, the day the seam is enabled shows flags from a different seed than subsequent days; multi-year runs repeat flags exactly.
- **Fix:** pass the run seed into the enable tool (`tools/registry/work-windows.ts:34`) and remove the literal at `engine/work-windows.ts:77`. Add `yearIndex` to the RNG coordinate via `rngPhaseCoordinate` (`src/farmbench/core/rng.ts`) and test that `(seed, year 0, day 10) !== (seed, year 1, day 10)`.

## F-06 — Medium-High — orientation cannot see the window

- **Evidence:** `Observation` (`src/farmbench/engine/observe.ts:444+`) has no work-window field; `FieldObservation` (`:173-188`) has only soil/stand data. The `read` handler returns `day`, `fieldId`, `windows` and alert **IDs** (`tools/registry/work-windows.ts:44-54`), not `smokeIndex`, `lightningWindow`, a probability or `restartDelayHours`; the AQI value appears only inside the `workwindow:smoke` alert message (`engine/work-windows.ts:155-162`). Those alerts carry no `enablingTool`, unlike many observation alerts. [[lat.md/tools#Observations]]
- **Effect:** the agent cannot distinguish an unenabled seam from a genuinely open window, cannot see raw drivers, and gets no executable next step from the alert.
- **Fix:** add a `workWindow` view to `Observation` and a verdict to `FieldObservation`, including `enabled`, raw flags and the three statuses; return raw flags from `read`; add `enablingTool:'manage_work_windows'` to an alert emitted when the seam is absent. [[lat.md/weather#Work windows]]

## F-07 — Medium-High — tool not discoverable in the text prompt

- **Evidence:** 398 tools have registry `order` entries; `MAX_PROMPT_TOOL_NAMES = 200` (`src/farmbench/providers/prompt.ts:144`), priority names at `:166-176` exclude `manage_work_windows`, and order `108.0` (`tools/registry/work-windows.ts:20`) ranks ~303 of 398, so `visibleToolNames(...).slice(0, 200)` (`:176,282`) omits it from `Available tools:`.
- **Effect:** text-only callers cannot see the only entry point for the whole lens; native tool-callers see the schema but still receive no hint to call `enable` first.
- **Fix:** add `manage_work_windows` to the curated priority list in `src/farmbench/providers/prompt.ts` (or raise the cap), and fold its `enable` prerequisite into the protocol lines that already explain work-order bindings and frost overrides. [[lat.md/providers#Prompt module]]

## F-08 — Medium — rescheduling is blind to the window

- **Evidence:** `ResumeConditions` is closed to `min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks` (`src/farmbench/engine/scheduler/carry-over.ts:44-47,59-63`), rejecting other keys (`:73-76`). Both resume tools compute `windowOpen` solely from `order.dueDay` (`tools/registry/scheduler.ts:900,1031`) and hard-code `operatorAvailable:true` (`:1031-1034`); `observedFromArgs` takes four weather numbers from the caller (`:1091-1100`). `autoResumePlan` has no Night caller in `engine/scheduler/index.ts#runScheduler`.
- **Effect:** an agent cannot hold an order until smoke clears or lightning passes, a due date on a closed day counts as "open," and reopening windows never restart work automatically. [[lat.md/scheduler#Carry-over and resume]]
- **Fix:** extend `ResumeConditions`/`ObservedConditions` with smoke/lightning fields, derive observed values from state (`dailyWeather` + cached seam) rather than caller args, conjoin `assessWorkWindow` into `windowOpen`, and call `autoResumePlan` from the Night scheduler with an `enablingTool:'resume_work_order'` alert.

## F-09 — Medium — dead code, parallel channels and stale docs

- **Evidence:** `restartDelayHours` is set on lightning days (`engine/work-windows.ts:23,64`) and read nowhere. Smoke/lightning draw on `weather.ops` (`:50-58`, `core/rng.ts:84`) while spray/harvest gates read `dailyWeather` (`work-order-label-checks.ts:105-116`, `registry-work-order-harvest.ts:210-230`) — two unbridged weather channels. `lat.md/validity-evidence.md#Baselines` says the script is "profitable on one of the three seeds" and in the same paragraph "unprofitable on all three"; the artifact supports the latter. `lat.md/agent-readiness.md#Agent readiness audits` says `autoResumeDecision` has no caller, but `tools/registry/scheduler.ts:890,1028` now calls it.
- **Effect:** a reader can mistake a dead field or stale doc for live mechanics, and the calibration story is internally contradictory.
- **Fix:** delete `restartDelayHours` or make it a real two-hour resume delay; consolidate both channels through one observed-weather helper; correct the two stale sentences in `lat.md` (a documentation change outside this audit folder).

## F-10 — Info (verified working, no fix required)

- `workWindowForDay` produces deterministic, seeded, season-scaled flags on the isolated `weather.ops` stream (`engine/work-windows.ts:45-66`), and `assessWorkWindow` genuinely consolidates smoke, lightning and trafficability into three statuses (`:101-138`).
- `SMOKE_RESTRICT_INDEX = 55` and `LIGHTNING_BASE_PROBABILITY = 0.06` are real exported constants (`:13,15`).
- `workWindowToolEntries` is registered (`tools/registry.ts:85,112`) and its `read`/`enable` handlers mutate or read real state (`tools/registry/work-windows.ts:18-61`); fallback args expose `action`, `fieldId`, `field_id` (`tools/input-schema-fallbacks.json`).
- `advanceWorkWindowNight` is wired for owner-only and crewed farms via `runNightDomainPasses` (`engine/labor-system.ts:553,598,943`) and really replaces the cached seam.
- `workWindowAlerts` is merged into `buildObservation` (`engine/observe.ts:961`) and produces high-severity smoke/lightning alerts when the seam exists.
- Focused tests cover determinism, absent-seam neutrality, trafficability, night caching and tool reachability (`tests/unit/engine/work-windows.test.ts:30-76`).
- Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and dual-basis scoring (`engine/scoring.ts#scoreFarmRun`) work. [[lat.md/architecture#Rulesets and comparability]]

## Recommended fix order

1. **F-02, F-04, F-05** — make the seam actually exist in a fixed-seed run, cache the correct day, and use one consistent seed. Without this there is no phenomenon to gate.
2. **F-01** — wire `assessWorkWindow` into spray, harvest and crew gates with canonical rejection codes. This is the core of the lens: smoke and lightning must be able to stop work.
3. **F-06, F-07** — expose enabled-state, raw flags, verdicts and enabling tools in observations and the prompt so an agent can perceive and discover the mechanic.
4. **F-08** — make pause/resume window-aware and add a nightly auto-resume so rescheduling actually settles when the window reopens.
5. **F-03** — add the scenario/driver and priced consequence, then rebalance economics with a published profitability floor and verify a window-aware agent beats a naive one on seed 1.
6. **F-09** — remove dead code, unify the weather channels and correct the stale docs once the implemented state has changed.
