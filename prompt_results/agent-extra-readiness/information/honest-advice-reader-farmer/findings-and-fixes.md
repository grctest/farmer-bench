# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/extra-prompts/information/01-honest-advice-reader-farmer.md`.

Evidence classes: `source-verified` (file/symbol + live-caller chain) and `runtime-probed` (fixed-seed `--seed 1` dispatcher/handler probes). Every finding below cites at least one of the two.

---

## F1 — HIGH — `get_advice` publishes the hidden truth beside the perturbed observation for 4 of 5 weather topics

**Where**
- `src/farmbench/tools/registry/info-advice.ts#weatherAdviceGround` (lines 109-165) sets `truth = minTempC` for `weather`/`cold`/`frost`, and `truth = storm ? 1 : 0` for `storm`.
- `src/farmbench/tools/registry/info-advice.ts#sanitizedAdviceTopicData` (196-210) allow-lists numeric `coldIndex`/`coldThresholdC` and boolean `storm`.
- `src/farmbench/tools/registry/info-advice.ts#publishedForecast` (219-240) spreads the whole `WeatherForecast` including the raw `point`.
- The response spreads both at `info-advice.ts:848` (`sanitizedAdviceTopicData(weather)`) and `:852` (`forecast: published`).

**Live caller chain**
`infoAdviceToolEntries` (`info-advice.ts:267`) → dispatcher `invokeTool('get_advice')` → `weatherAdviceGround` → `adviceObservation` (noisy value) **plus** `sanitizedAdviceTopicData` and `publishedForecast` (raw truth). The observation object itself is clean; the sibling fields are not.

**Observed (`--seed 1`, day 1, `extension_bulletin`)**
- `cold`: engine truth `tMinC = 2`; `observation.value = 1.65`; response `coldIndex = 2`; `forecast.point.tMinC = 2`.
- `weather`: truth `2`; `observation.value = 1.65`; `coldIndex = 2`; `forecast.point.tMinC = 2`.
- `frost`: truth `2`; `observation.value = 1.65`; `forecast.point.tMinC = 2`.
- `storm`: truth `false`; `observation.value = -0.2`; response `storm = false`.
- 365-day seed-1 handler sweep (`/tmp/probe-advice-season-direct.ts`): `coldIndex === truth` on **365/365** days, `forecast.point.tMinC === truth` on **365/365** days, while `observation.value === truth` only 3/365.

**Why it matters**
The lens requires that `get_advice` never reveal hidden truth, even indirectly, and that the published error scale not let an agent reconstruct the concealed value. Here the concealed value is published literally, so the perturbation and errorBand are cosmetic for `weather`, `cold`, `frost` and `storm`. An agent can read exact temperatures and the storm gate from the self-described "provisional" read.

**Fix**
- `info-advice.ts#sanitizedAdviceTopicData`: drop `coldIndex` (and any field derived from the raw `minTempC` such as `coldRisk`, `frostGate`, `frostRequiresOverride`, `frostQualityRisk`), or recompute them from the noisy `observation.value` and publish only the verdict.
- `info-advice.ts#publishedForecast`: do not spread `...forecast`; publish only the confidence intervals (fidelity-scaled) and, if a central value is needed, set `point` entries from `observation.value` rather than the raw forecast.
- `storm`: do not include the raw `storm` boolean in the immediate (provisional) response; keep the categorical truth internal to the delivered signal and gate.
- Add a seed-1 regression asserting no response field equals the engine truth for a day while `observation.value !== truth`.

---

## F2 — HIGH — `paid_weather_service` fails the state invariant on every weather topic, so the weather advice/settlement seam is unreachable

**Where**
- `src/farmbench/tools/registry/info-advice.ts:716-730` stages `weatherSignalRequests` whenever `weather !== null && source.id === 'paid_weather_service'` (all 5 weather topics).
- `src/farmbench/engine/state/invariants-extra.ts#pendingAdviceRequestInvalid` (1640-1657) rejects any request whose topic fails `isAdviceTopic(request.topic)` (`:1644`).
- `src/farmbench/engine/market-advice.ts#ADVICE_TOPICS` (33-44) + `isAdviceTopic` (47-49) contain only market topics (`price, yield, basis, hta, options, supply_shock, buyer_reputation`); weather topics are not included.
- `src/farmbench/engine/state/invariants-extra.ts#assertAdviceState` (1683-1728) throws `TypeError('weather advice request is invalid')` at `:1720`.
- `src/farmbench/runner/dispatcher.ts:1659-1679` catches the invariant error, returns `VALIDATION_ERROR` / `INVARIANT_VIOLATION`, and does not commit the state.

**Live caller chain**
`get_advice` (source `paid_weather_service`, topic `weather|heat|cold|storm|frost`) → `makePendingAdviceRequest` → `weatherSignalRequests` → dispatcher `assertStateInvariants` → `assertAdviceState` → throw → rejected envelope.

**Observed (`--seed 1` dispatcher, `/tmp/probe-paid-weather.ts`)**

| topic | code | message |
|---|---|---|
| `weather` | `VALIDATION_ERROR` | `weather advice request is invalid` |
| `heat` | `VALIDATION_ERROR` | `weather advice request is invalid` |
| `cold` | `VALIDATION_ERROR` | `weather advice request is invalid` |
| `storm` | `VALIDATION_ERROR` | `weather advice request is invalid` |
| `frost` | `VALIDATION_ERROR` | `weather advice request is invalid` |

**Why it matters**
`paid_weather_service` is the only `weather_service`-kind source and the only path that stages a decision-usable weather signal (`info-advice.ts:716`). The documented weather settlement seam (storm gate / frost gate) is therefore dead through the public tool surface. A farmer agent cannot buy the paid weather read at all.

**Fix**
- Widen the weather-request invariant to accept weather topics: move the weather topic list (`WEATHER_ADVICE_TOPICS`) to a shared module (e.g. `engine/info-network.ts` or `engine/market-advice.ts`) and validate `isAdviceTopic(topic) || isWeatherAdviceTopic(topic)` in `pendingAdviceRequestInvalid` / `assertAdviceState`.
- Add a seed-1 regression that buys `paid_weather_service` for `storm` and asserts the envelope is `OK` and the signal is delivered by `advanceAdviceNight`.

---

## F3 — MEDIUM — The initial `get_observation` omits the advice source catalog and the `get_advice` hint

**Where**
- `src/farmbench/engine/observe.ts#buildObservation` (5509) gates the `info` slice on `state.extendedSystems.infoNetwork` existing (`:5630-5634`); `adviceSources` is at `:5730`, `enablingTool: 'get_advice'` at `:5838`, slice attached at `:6017`.

**Observed (`--seed 1` dispatcher, `/tmp/probe-advice-seed1b.ts`)**
- Fresh run: `state.extendedSystems` = `{ wellbeing, infrastructure }`; `get_observation` has no `info` key (`data.info === undefined`); no `adviceSources`, no `enablingTool`.
- After one `get_advice` call: `info.enablingTool = "get_advice"`, `info.adviceSources.length = 8`.
- Tool list already includes `get_advice` before any call (`availableTools(session)` → 520 tools including `get_advice`), so tool exposure is fine but the observation surface is not.

**Fix**
- In `buildObservation`, always project the static published catalog `PUBLISHED_ADVICE_SOURCES` (and `enablingTool: 'get_advice'`) even when `infoNetwork` is undefined, or initialize `extendedSystems.infoNetwork` at run creation so the slice exists from tick 0.

---

## F4 — LOW — `rumourTruthRate` is a deprecated alias with no live caller; docs describe it as the truth-frequency setter

**Where**
- `src/farmbench/engine/info-network.ts:156-157` — `@deprecated` alias of `clampRumourDraw`; only re-exported through `public/engine.ts:844` and `public/engine-misc.ts:94`.
- The actual truth draw is `uniform(seed, 'advice', observedDay, 'rumour:...:truth', 0)` at `info-network.ts:308`.
- Repo docs (`lat.md/information-programs.md#Advice and rumours`) name `rumourTruthRate` as the truth-frequency setter, which conflicts with the deprecation comment ("not a measured truth rate").

**Fix**
- Update the doc to reference `clampRumourDraw` and the seeded rune, or remove the deprecated alias from the public barrel (and the docs) if no consumer remains.

---

## Summary

| Severity | Finding | Outcome |
|---|---|---|
| High | F1 weather truth published beside observation | leaky guard (365/365 days) |
| High | F2 paid_weather_service rejected by invariant | weather advice/settlement unreachable |
| Medium | F3 initial observation omits advice sources | orientation gap |
| Low | F4 `rumourTruthRate` dead alias / doc drift | cleanup |

**Overall verdict: leaky / not ready.** The `adviceObservation` field itself is honest and the error band is not algebraically reconstructible, but the live response defeats the withholding for four weather topics and the only paid weather path is completely unreadable.

---

## Implementation status

Implemented on 2026-12-30 against the current tree. All four findings are implemented and verified.

### F1 — HIGH — Implemented and verified

**Files and symbols**
- `src/farmbench/tools/registry/info-advice.ts`
  - `publishedWeatherTopicData` (new): rebuilds the provisional weather readout from `observation.value`; `coldIndex`/`coldRisk` and the frost gate are derived from the reported value; `storm` and `workWindowCode` are withheld from the provisional response.
  - `publishedForecast` (updated): takes the reported observation value, replaces `point.tMinC` with it and recentres the `confidence.tMinC` interval on it (`p50 = observation.value`), keeping the fidelity-tightened half-width.
  - `sanitizedAdviceTopicData` now filters a plain record instead of the raw `weather.topicData`.
  - The internal `weatherSignalRequests` payload still carries the categorical `storm` truth for the work-order gate; only the provisional response is redacted.

**Tests / evidence**
- `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts`
  - `Honest-advice F1: cold read centres every published temperature field on the noisy observation` — `coldIndex`, `point.tMinC` and `confidence.tMinC.p50` equal `observation.value`.
  - `Honest-advice F1: storm read omits the categorical truth and work-window verdict` — `storm` and `workWindowCode` are absent.
  - `Honest-advice F1: a 365-day cold sweep never publishes the raw forecast truth` — 365/365 days publish observation-derived fields; 0/365 leaks while `observation.value !== truth`.
- `bun test tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` → 30 pass, 0 fail.

**Intentional behaviour change**
- The provisional weather read no longer mirrors the raw point forecast: its central temperature value and band centre are the noisy observation. The categorical storm truth is available only on the delayed, decision-usable signal.

### F2 — HIGH — Implemented and verified

**Files and symbols**
- `src/farmbench/engine/market-advice.ts` — published `WEATHER_ADVICE_TOPICS`, `WeatherAdviceTopic`, `isWeatherAdviceTopic` and `isStagedAdviceTopic` as the shared advice-topic authority.
- `src/farmbench/engine/state/invariants-extra.ts` — `pendingAdviceRequestInvalid` and `priceSignalInvalid` now validate with `isStagedAdviceTopic`, so pending weather requests and delivered weather signals satisfy the invariant.
- `src/farmbench/tools/registry/info-advice.ts` — imports the shared weather-topic helpers rather than defining a private copy.

**Tests / evidence**
- `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts`
  - `Honest-advice F2: every weather topic stages a valid weather signal and delivers it` — dispatcher buy for `weather`, `heat`, `cold`, `storm`, `frost` returns `ok`, passes `assertStateInvariants`, stages `weatherSignalRequests`, and `advanceAdviceNight` delivers a signal that also survives invariants.
  - `PWS-12` session tests now pass (they previously failed on the invariant).
- `tests/market-advice-settlement.test.ts` → 9 pass, 0 fail (weather staging, delivery and storm gate).

**Stale test repaired**
- `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` `PWS-03 positive` was asserting the superseded provisional-read-gates-harvest contract. It now builds a delivered frost signal and asserts `FROST_RISK` with `signalRef` and `enablingTool: 'get_advice'`.

### F3 — MEDIUM — Implemented and verified

**Files and symbols**
- `src/farmbench/engine/observe.ts` — `buildObservation` now uses `state.extendedSystems?.infoNetwork ?? { rumours: 0 }` and always emits the `info` slice (static `adviceSources` catalog and `enablingTool: 'get_advice'`), with empty read/pending/subscription state when the seam has not been created.

**Tests / evidence**
- `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts` `PWS-10 negative` updated to the new contract: a fresh run publishes `enablingTool: 'get_advice'`, all 8 catalogued sources, and no phantom `adviceReads`, `pendingAdvice` or `subscriptionIds`. Passes.

### F4 — LOW — Implemented and verified

**Files and symbols**
- `lat.md/information-programs.md#Advice and rumours` — replaced the false claim that `rumourTruthRate` sets truth frequency with a link to `clampRumourDraw` and the seeded `advice`-stream rune (`rumour:...:truth`).
- The deprecated `rumourTruthRate` alias stays in `src/farmbench/engine/info-network.ts` for public API compatibility (pinned by `tests/unit/engine/enh-slice-23b.test.ts`).

**Tests / evidence**
- `lat check` reports no error referencing `lat.md/information-programs.md` (the repo has unrelated pre-existing `lat check` findings elsewhere).

### Note on finding numbering

`03-source-catalog.md` refers to the dead alias as "F5"; the canonical finding id in this file is **F4**. No separate F5 exists.
