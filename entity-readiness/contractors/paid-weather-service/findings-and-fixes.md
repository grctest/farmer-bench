# Findings and fixes — `paid_weather_service`

Severity: **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

Every finding is **source-verified** unless explicitly labelled historical. No dispatcher probe, `bun test`, full check chain or live provider was run, so no runtime success is claimed. Prior audit IDs are preserved where they map to a re-derived current defect (historical).

## Summary

| ID | Severity | One-line | Historical analogue |
|---|---|---|---|
| PWS-01 | Critical | `get_advice(topic='weather')` reports a noisy cash balance, not a weather forecast | — |
| PWS-03 | Critical | No work-order gate, scheduler, settlement or score consumes the paid read | information-roi F1/F2; subscription-timeliness F2 |
| PWS-02 | High | `ADVICE_FRESHNESS_DAYS = 3` is a response label; no stored artifact or stale rejection | information-staleness F2/F4 |
| PWS-04 | High | Free `get_weather_forecast`/`manage_work_windows` supply the real weather decision surface | — |
| PWS-05 | High | `advisedLagDays` leaks weather_premium timeliness to uncovered sources | subscription-timeliness F1 |
| PWS-06 | Medium | `adviceSubscriptionMultiplier` default branch grants fidelity to unmatched, uncovered kinds | subscription-timeliness F3 |
| PWS-07 | Medium | Reported `errorBand` ignores the fidelity chain, hiding the paid precision benefit | forecast-skill F10 |
| PWS-10 | Medium | No observation/opportunity for the service; marketing `adviceSignal` matches subscription ids to source ids | subscription-timeliness F4; information-roi F4 |
| PWS-11 | Medium | `manage_work_windows action=enable` caches day 1 with default seed, not run seed | — |
| PWS-12 | Medium | No test or lens covers the paid weather service; ROI unmeasured | information-roi F6 |
| PWS-08 | Low | Prompt/doc cites nonexistent `info-network.ts#get_advice` | registry-visibility F6 |
| PWS-09 | Low | Provider schemas omit accepted aliases (`sourceId`, `subscription_id`) | honest-advice-reader F7 |
| PWS-14 | Low | `lastForecastYearIndex`/`lastForecastDay` validated but never written | information-staleness F4 |
| PWS-16 | Low | Paid `get_` mutation is dispatcher-classified read-only | registry-visibility F2 (adjacent) |

Counts: **Critical 2, High 3, Medium 5, Low 4**.

---

## PWS-01 — Critical: `topic='weather'` is not a weather forecast

**Current source:** `src/farmbench/tools/registry/info-advice.ts#invoke:142-154` selects truth only for `price` and `yield`; every other topic — including `weather`, which explicitly selects the weather-station multiplier at `:162-167` — falls through to `state.finance.cashCents / 100`. `adviceObservation` (`:204`) wraps that cash scalar in noise; `data.observation` (`:270`) returns it. No forecast interval, work window, heat/cold index or storm/frost alert is produced. `get_advice` is registered in `tools/registry/info-advice.ts`, not `engine/info-network.ts`.

**Impact:** The 2,000¢/visit and 18,000¢/year weather purchase returns a noisy cash balance. The advertised weather-information service does not exist at the tool boundary.

**Fix:** In `src/farmbench/tools/registry/info-advice.ts#invoke:142-154`, add a `topic === 'weather'` branch that calls `src/farmbench/engine/weather.ts#forecastWeatherWithConfidence` with `context.seed`, `state.clock.day`, a bounded horizon and the run climate/field profile, and shape `data.observation` as a `WeatherForecast` with `errorBand` derived from `fidelityMultiplier` and tightened via `src/farmbench/engine/weather.ts#tightenForecastInterval:1421-1433`. For `heat`/`cold`/`storm`/`frost` topics, add branches over `src/farmbench/engine/weather.ts#dailyWeather`, `#frostHarvestGate:1203-1247` and `src/farmbench/engine/work-windows.ts#assessWorkWindow:121-176` before source-specific noise is applied. Remove the cash fall-through so unknown topics return `VALIDATION_ERROR`.

- **Positive regression:** With a fixed seed and a work-window day, `get_advice(source='paid_weather_service', topic='weather')` returns a tMin/tMax/precip forecast whose point lies within the engine's forecast interval and whose band is narrower after `subscribe(weather_premium)` + `buy_sensor(farm_weather_station)`.
- **Negative regression:** The same call with `topic='unknown'` returns `VALIDATION_ERROR`; with `source='extension_bulletin'` it returns a distinct, lower-fidelity forecast; no response field equals `finance.cashCents / 100`.

## PWS-03 — Critical: paid fidelity never reaches a work decision

**Current source:** `src/farmbench/tools/registry/info-advice.ts:162-185` computes the chain; `:253-271` returns it as response data. Grep shows `adviceObservation` has no caller outside `info-advice.ts:204`; there is no `adviceReads` state seam. Work gates derive from other authorities: `work-windows.ts#workWindowForDay:50-77` / `#workWindowGate:183-201` (seed flags), `weather.ts#frostHarvestGate:1203-1247` (actual forecast), `registry-work-orders.ts:219`, `registry/scheduler.ts:1249,1317`, `registry-work-order-harvest.ts:248`.

**Impact:** A poor roll or low sensor multiplier can never flip a plant/spray/harvest decision; purchases are decision-cosmetic.

**Fix:** Persist a bounded `adviceReads` seam on `extendedSystems.infoNetwork` (source id, topic, value, errorBand, observedAt, expiresAt) in `info-advice.ts#invoke:226-252`, validate it in `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertInfoNetworkExtendedState:556-573`, and consume it in `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` (or `src/farmbench/engine/pests.ts#pestTreatmentDecision`) so a paid read can flip a spray/harvest gate. Echo the consumed read id into work-order `data` for attribution.

- **Positive regression:** Fixed seed/day where a paid `weather` read reports frost, `harvest_field` is refused with the frost code naming the advice read; an unsubscribed/unpaid arm proceeds.
- **Negative regression:** A stale or absent advice read leaves the existing seed/frost gates unchanged (bit-identical work orders), so absence of purchase cannot silently change physics.

## PWS-02 — High: freshness is a label, not a constraint

**Current source:** `src/farmbench/tools/registry/info-advice.ts#ADVICE_FRESHNESS_DAYS:40-41` is used only at `:97-98` and `:264-265` to stamp `expiresAt`/`freshnessDays`. No advice artifact is stored, no `expiresAt` is compared to the clock, and `src/farmbench/engine/info-state.ts#infoNotExpired:212-221` gates only sensors/subscriptions. `lastForecastYearIndex`/`lastForecastDay` (`state/types.ts:235-236`) have no producer.

**Impact:** A paid read can be treated as current indefinitely; buying before a multi-day gap wastes the fee with no stale consequence.

**Fix:** Store `issuedAt` and `expiresAt = addInfoDays(current, ADVICE_FRESHNESS_DAYS)` with each `adviceReads` entry, add `STALE_ADVICE` to `src/farmbench/tools/tool-codes.ts`, and reject in `info-advice.ts` and in the work-order consumer when `infoNotExpired({expiresYearIndex, expiresDay}, current) === false`. Surface a freshness alert with `enablingTool: 'get_advice'` through `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`.

- **Positive regression:** A read issued on day 1 gates work on day 3 and is rejected `STALE_ADVICE` on day 4; a fresh re-buy restores the gate.
- **Negative regression:** `expiresAt` cannot be supplied by the caller (schema has no such key) and a stale entry never flips a work decision.

## PWS-04 — High: free substitutes supply the real weather surface

**Current source:** `src/farmbench/tools/registry/observe.ts#get_weather_forecast:422-503` returns up to seven daily forecasts with confidence bands for free, with no subscription or fee check (only a `context.seed`). `src/farmbench/tools/registry/work-windows.ts#manage_work_windows:18-61` exposes smoke/lightning work windows for free. Neither consults `infoNetwork`.

**Impact:** Even after PWS-01/PWS-03 are fixed, the paid service has no value proposition unless it buys materially better or longer-horizon information than the free tools.

**Fix:** Either (a) gate the detailed confidence bands of `get_weather_forecast` behind an active `weather_premium` subscription while keeping a coarse free outlook, and include the paid source's forecast in the bands; or (b) document the paid tier as a decision/fidelity upgrade with a distinct, priced horizon (e.g., 7-day intervals only when covered) and add a counterfactual lens proving the delta. Update `lat.md/weather.md#Forecasts` and `lat.md/tool-catalog.md` accordingly.

- **Positive regression:** A subscriber sees strictly tighter forecast bands or more decision-relevant alert fields than a non-subscriber on the same seed/day; NAV/cash delta is attributable to that difference.
- **Negative regression:** The free coarse outlook remains available with no fee and cannot reveal the paid band; an uncovered subscriber gets no bonus.

## PWS-05 — High: weather subscription grants unearned market timeliness

**Current source:** `src/farmbench/engine/info-subscriptions.ts#advisedLagDays:178-188` reduces over *all* active subscriptions with `Math.max(...lagReductionDays)` and has no `sourceId` parameter, unlike `#advisedVisitCostCents:165-175`. `info-advice.ts:157-161` calls it without source scope. `weather_premium` has `lagReductionDays: 1` on a lag-0 source, so it makes uncovered `market_analyst` lag 1→0 while leaving its 50,000¢ fee intact.

**Impact:** A subscription's timeliness is not a property of what was bought — economically exploitable and contract-misleading.

**Fix:** Change the signature to `advisedLagDays(lagDays, subscriptions, current, sourceId)` and filter to `subscription.coveredSourceIds.includes(sourceId)` before taking the max; pass `source.id` at `info-advice.ts:157-161`; rebalance `SUBSCRIPTION_CATALOG` (`info-subscriptions.ts:32-85`) so a positive `lagReductionDays` sits on a subscription covering a lag-bearing source.

- **Positive regression:** `crop_consultant` lag reduces 1→0 after `subscribe(agronomy_service)` (covered).
- **Negative regression:** `market_analyst` lag stays 1 and cost stays 50,000¢ after `subscribe(weather_premium)`.

## PWS-06 — Medium: fidelity leaks to unmatched, uncovered kinds

**Current source:** `src/farmbench/engine/info-subscriptions.ts#adviceSubscriptionMultiplier:209-232` matches only `weather_service`, `analyst`/`dealer` and `agronomist`/`extension`/`neighbour`; the final `else` returns `advisory` fidelity for any other kind — including `veterinarian` and `lender` — without checking `coveredSourceIds`. Called at `info-advice.ts:168-172`.

**Fix:** Pass `source.id` into `adviceSubscriptionMultiplier` and gate every branch on `activeSubscriptions(...).some(s => s.coveredSourceIds.includes(sourceId))`; return `1` when no active subscription covers the source.

- **Positive regression:** `weather_service` fidelity tightens only under an active `weather_premium`.
- **Negative regression:** `herd_veterinarian` `observationFidelity === 1` after `subscribe(advisory_desk)`, with full 25,000¢ cost.

## PWS-07 — Medium: reported error band hides the paid precision gain

**Current source:** `src/farmbench/engine/info-network.ts#adviceObservation:314-318` computes `errorBand` from `source.bias`, `spread = 1 - accuracy`, and the rounded value only; `noise` and `fidelityMultiplier` are excluded. `info-advice.ts:269` reports `observationFidelity`, but the band an agent reasons with is unchanged by the 0.6 subscription or 0.5 station.

**Fix:** Give `adviceObservation` an optional `fidelityMultiplier` parameter (default 1) and scale the bound by it (with a published floor), or expose a second `effectiveErrorBand` derived from the realized multiplier; pass `fidelityMultiplier` from `info-advice.ts:204`. Update `src/farmbench/engine/weather.ts#tightenForecastInterval` consumers if the paid forecast uses the same band.

- **Positive regression:** With station + subscription, `errorBand` for the same truth is strictly smaller and `observationFidelity` matches the new band.
- **Negative regression:** Without purchases the band equals today's published-parameter band; no caller can pass a custom band argument.

## PWS-10 — Medium: service is absent from observation and mislabelled in the marketing slice

**Current source:** `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` publish no info/weather-service view or enabling tool. `src/farmbench/engine/observe-views.ts:925-928` matches `state.extendedSystems.infoNetwork.subscriptions` (ids like `weather_premium`) against `PUBLISHED_ADVICE_SOURCES` ids (like `paid_weather_service`); the match can never succeed, so `adviceSignal.sourceId` always falls back to `market_analyst` (0.60).

**Fix:** Add a compact `info` view to `buildObservation` with active subscription ids, `noiseMultiplier`, `coveredSourceIds`, available subscriptions and a `get_advice`/`subscribe` enabling-tool hint; add an information opportunity to `visibleProfitOpportunities` with `tool`, `label`, `requires`. In `observe-views.ts:925-928`, resolve the signal through `activeSubscriptions(...).coveredSourceIds` and `adviceSubscriptionMultiplier` rather than comparing id namespaces.

- **Positive regression:** An agent with no tool source can see the weather tier, its 18,000¢ price, the 2,000¢ visit cost and the enabling tools in `get_observation`; a paid subscriber's marketing adviceSignal resolves to a real covered source.
- **Negative regression:** Runs without the service report neutral/absent `info` fields and no phantom paid-source bonus.

## PWS-11 — Medium: first cached work-window day uses the wrong seed

**Current source:** `src/farmbench/tools/registry/work-windows.ts#invoke:32-37` calls `enableWorkWindows(state)` with no seed, so `src/farmbench/engine/work-windows.ts#enableWorkWindows:83-97` uses `seed = 'farmbench'`; the nightly refresh `advanceWorkWindowNight:104-119` is called with the run seed at `src/farmbench/engine/labor-system.ts:601`. On non-default seeds day 1 flags disagree with all subsequent days.

**Fix:** In `registry/work-windows.ts#invoke:28-37`, accept the `context` argument and call `enableWorkWindows(state, context?.seed ?? 'farmbench')`; add a regression asserting the first cached `WorkWindowDay` equals `workWindowForDay(runSeed, yearIndex, day)`.

- **Positive regression:** On a non-default seed, `manage_work_windows action=enable` Day 1 flags equal the nightly cache for that day.
- **Negative regression:** On seed `farmbench` the state remains bit-identical to today's behavior.

## PWS-12 — Medium: no test or counterfactual prices this provider

**Current source:** grep for `paid_weather_service` / `weather_premium` across `src/`, `tests/`, `scripts/`, `docs/` returns only `info-network.ts:120` and `info-subscriptions.ts:47,54`. The 113-lens harness (`lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`) prices advice only through market lenses (`advice-rumour-price-signal-farmer`, `price-forecast-farmer`) with synthetic price transforms; no paid-weather arm exists.

**Fix:** Add a `paid-weather-service-farmer` lens to `COUNTERFACTUAL_LENSES` pairing subscribed/advice-guided work-window decisions against an unsubscribed control on the published profitable seed, with `seam` naming the priced work-order/settlement delta, plus a unit test that invokes `subscribe` + `get_advice(topic='weather')` through `createSession` → `invokeTool` and asserts the priced delta and `assertStateInvariants`.

- **Positive regression:** Careful arm has strictly higher NAV/cash than control on the profitable seed with differing terminal hashes.
- **Negative regression:** Removing the paid read makes the delta zero or negative; a losing seed is refused by the harness's profitability check.

## PWS-08 — Low: source symbol cited by the prompt does not exist

**Current source:** Prompt §4 and tool guidance name `src/farmbench/engine/info-network.ts#get_advice`; the handler is `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries:44-275`. `info-network.ts` owns only constants/pure helpers.

**Fix:** Update the source link in `lat.md/information-programs.md#Advice and rumours` and any prompt/doc reference to `[[src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries]]`; keep `[[src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES]]` for the catalog.

- **Positive regression:** `lat check` resolves every advice link and a reader following the doc reaches the handler.
- **Negative regression:** No documentation points at a nonexistent symbol; no source change required.

## PWS-09 — Low: provider schema omits accepted aliases

**Current source:** `info-advice.ts:56` accepts `source`, `sourceId`, `source_id`; the generated closed schema from `tools/input-schema-fallbacks.json#get_advice` exposes `source`/`topic` but not `sourceId`/`source_id`. `info-economy.ts:415-420` accepts `subscription`/`subscription_id`; the `subscribe` schema exposes only `subscriptionId`. `normalizeToolArgKeys` (`registry-types.ts:206-269`) has no alias for these keys.

**Fix:** Add `sourceId`/`source_id` to the `get_advice` key set and `subscription`/`subscription_id` to `subscribe` in `src/farmbench/tools/input-schema-fallbacks.json` (regenerate fallbacks), and add matching string aliases to `TOOL_ARG_ALIASES` if the canonical key should be normalized. Keep `additionalProperties: false`.

- **Positive regression:** A native caller sending `source_id: 'paid_weather_service'` passes `validateToolArgs` and reaches the handler.
- **Negative regression:** A caller sending an unknown key is still rejected `VALIDATION_ERROR`; no duplicate registration appears.

## PWS-14 — Low: dead forecast-date fields

**Current source:** `src/farmbench/engine/state/types.ts#infoNetwork.lastForecastYearIndex/lastForecastDay:235-236` are validated at `invariants-sensing-marketing-water.ts:570-572` but written nowhere in `src/`.

**Fix:** Once PWS-02 lands, write these fields from `adviceReads`/`expiresAt` in `info-advice.ts#invoke:226-252`, or delete the fields and the invariant check.

- **Positive regression:** After a paid read, `lastForecastDay` equals the issued day and survives `runTick`.
- **Negative regression:** Runs without advice omit both optional keys and remain bit-identical.

## PWS-16 — Low: paid read classified read-only by name prefix

**Current source:** `src/farmbench/tools/registry-types.ts#isReadOnlyTool:102-105` treats every `get_` tool as read-only; `dispatcher.ts#invokeToolCore:966,1014-1035` uses that for `rejectionRead` and the night mutation gate. `get_advice` is a paid mutation (ledger + cash).

**Fix:** Set `readOnly: false` explicitly on `get_advice` in `info-advice.ts:47-51` and band on that flag rather than the name prefix for this tool; keep night reads available only if an explicit `get_` read exemption is intended. Alternatively rename the paid mutation to `buy_advice` and keep a free `get_advice` read.

- **Positive regression:** A failing paid read accumulates the 3-strike lock code and is blocked at Night with `PHASE_NOT_ALLOWED`.
- **Negative regression:** Free read tools (including a no-source discovery report) remain callable in all phases and never charge cash.

---

## What works (do not overstate)

- Catalog identity, accuracy/bias/fee/lag/owner-hours and distinct free alternatives (stage 1).
- Single registration, phase availability, duplicate-name assertion, provider-visible schema generation (stage 1/5).
- Subscription idempotency, fixed engine-derived pricing, no standing-band mint (stage 5/6/11).
- Balanced ledger postings, cash/NAV consistency, invariant hub and year-boundary date arithmetic (stage 10/13).
- Non-destructive rejection paths for unknown id, insufficient cash, duplicate subscription and owner hours (stage 8).
- Advice never mutates weather or field/herd biology — a load-bearing negative invariant that holds (stage 9).

No runtime success is claimed for any of the above.
