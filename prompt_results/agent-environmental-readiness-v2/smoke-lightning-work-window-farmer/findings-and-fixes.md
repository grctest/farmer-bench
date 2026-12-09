# Findings and fixes - 18 smoke-lightning-work-window

Ranked Critical / High / Medium / Low. Counts: **Critical 0, High 2, Medium 2, Low 3**.

Enhanced counts (original -> enhanced): High 2 -> 2, Medium 2 -> 2, Low 3 -> 4 (NEW-01 added); no finding invalidated. See the enhancement pass summary at the end.

---

## F18-1 - Smoke index is an uncalibrated uniform draw, closing ~45% of days

- **Severity:** High
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/work-windows.ts:105`
  (`const smoke = uniform(seed, 'weather.ops', day, coordinate, 0);`) and the
  threshold at `:14` / `:215`.
- **Why it matters:** `uniform` returns 0..1, so `smokeIndex = round(smoke*100)`
  is uniform over 0..100 and exceeds `SMOKE_RESTRICT_INDEX` (55) on ~45% of all
  days regardless of season or fire. The shipped `wildfire_smoke` event is
  ~0.12/year (`lat.md/weather.md#Seed and rate authority`), so almost all
  "smoke" closures are noise. Outdoor, harvest and spray work are closed nearly
  half the year for no reason, and a real smoke episode is indistinguishable
  from the background.
- **Exact fix:** Replace the uniform draw with a calibrated model: a low
  seasonal baseline plus a seeded episode intensity applied only while
  `wildfire_smoke` is active (the event already raises the index to
  `WILDFIRE_SMOKE_INDEX` at `src/farmbench/engine/events.ts:995-1010`). Keep
  `>= 55` for genuine episodes.
- **Regression scenarios:**
  - Positive: a year with no wildfire_smoke event has only a small share of
    smoke-closed days; a year with the event has a clear closure cluster.
  - Negative: two seeds with identical event sequences differ only by the
    seeded episode intensity, not by a coin-flip per day.
- **Re-verified:** `src/farmbench/engine/work-windows.ts:105-113` still draws `uniform(...)` for smoke and `bernoulli(...)` for lightning on `weather.ops`; the threshold is `SMOKE_RESTRICT_INDEX = 55` at `:14` and the closed band at `:214-219`. `lat.md/weather.md` documents the 0-100 draw, so this is a calibration critique rather than an unintended behaviour. (source-verified)
- **Fix improvement:** Keep `workWindowForDay` pure (seed/year/day): do not read events inside it, because it is called from `enableWorkWindows` and the Night cache without a `FarmState`. Recalibrate the base draw to a low seasonal distribution and let the existing event bump in `assessWorkWindow` (`:203-212`) and `advanceWorkWindowNight` (`:166-178`) supply episodes. Note that changing the draw changes every golden replay on the `weather.ops` stream, so it needs a comparability/golden update, not just a constant tweak.

## F18-2 (High, scope corrected) - Tool read omits active events, disagreeing with the dispatch gate

- **Severity:** High
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/work-windows.ts:48`
  (`assessWorkWindow(state, field?.trafficable ?? true)`) versus
  `src/farmbench/engine/scheduler/index.ts:614-618` (dispatch passes
  `activeEvents` and `completedTick`) and
  `src/farmbench/tools/registry/field-work.ts:179-183`.
- **Why it matters:** The agent's explicit read can report `open` while
  dispatch refuses with `SMOKE_RESTRICTED`, because a `wildfire_smoke` event
  that started after the Night cache is not visible to the read. The agent then
  plans work that cannot run.
- **Exact fix:** Pass `activeEvents: state.events` and
  `completedTick: state.clock.ticks` into the read's `assessWorkWindow` call.
- **Regression scenarios:**
  - Positive: an active wildfire_smoke event makes the read and the dispatch
    gate both return `SMOKE_RESTRICTED`.
  - Negative: with no event the read's verdict equals the dispatch verdict for
    the same field trafficability.
- **Re-verified:** `src/farmbench/tools/registry/work-windows.ts:48` still calls `assessWorkWindow(state, field?.trafficable ?? true)` with no options; dispatch still passes `activeEvents` and `completedTick` (`src/farmbench/engine/scheduler/index.ts:607-619`). (source-verified)
- **Scope correction:** the same omission exists at two more gates that do not pass `activeEvents`/`completedTick`: the work-order creation gate (`src/farmbench/tools/registry-work-orders.ts:653-657`) and the Night-work gate (`src/farmbench/engine/labor-system.ts:543-545`). `workWindowAlerts` (`src/farmbench/engine/work-windows.ts:374-408`) also reads only the cached index, so an event that starts after the Night cache closes work at dispatch with no alert. The fix should pass the event list and completed tick at all four sites (or centralize the resolution in a `currentWorkWindow(state, completedTick)` helper). Regression: positive - an active `wildfire_smoke` event makes the tool read, the create-order gate, the night-work gate and the alert all agree with dispatch; negative - with no event every site matches today's verdicts.

## F18-3 - Smoke/lightning flags ignore the day's actual weather

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/work-windows.ts:94-121`
  (`workWindowForDay`).
- **Why it matters:** The function reads only `weather.ops` and never
  `dailyWeather`, precipitation, wind or `convectiveCellIntensity`. A clear dry
  day can be smoke-closed or lightning-closed, and a thunderstorm day can be
  open. The "consolidated weather verdict" is therefore not weather-consistent.
- **Exact fix:** Feed the day's weather into the flags: gate lightning on
  convective intensity/precip or an active storm event, and fold smoke episodes
  into the smoke term.
- **Regression scenarios:**
  - Positive: a zero-precipitation, low-intensity day is not lightning-closed.
  - Negative: a high convective-intensity day retains the summer lightning
    probability.
- **Re-verified:** `src/farmbench/engine/work-windows.ts:94-121` still reads only seed/year/day and the `weather.ops` stream; no `dailyWeather`, precipitation, wind or `convectiveCellIntensity` input. (source-verified)

## F18-4 (Medium, corrected) - Smoke/lightning omitted from observed resume conditions unless strict flag

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/scheduler/index.ts:587-593`
  (`strictResumeObservedEnabled`).
- **Why it matters:** With the flag off (default), `observedConditionsForOrder`
  drops `smokeIndex`/`lightningWindow`. The separate `workWindow` argument still
  gates, but any other reader of `ObservedConditions` gets a weather-blind view,
  and the two paths can diverge.
- **Exact fix:** Always populate smoke/lightning when the work-window seam
  exists; keep the strict flag for other observed fields.
- **Regression scenarios:**
  - Positive: resume decisions carry the window flags with the flag on and
    off.
  - Negative: without the seam the observed object is unchanged.
- **Re-verified:** `src/farmbench/engine/scheduler/index.ts:587-593` still returns the base observed object unless `strictResumeObservedEnabled(state.runConfig)`; the flag defaults false (`src/farmbench/engine/run-config.ts:334-336`). (source-verified)
- **Correction / improved fix:** even with the strict flag on, the observed values come from a fresh `workWindowForDay(seed, clock.yearIndex, clock.day)` (`scheduler/index.ts:588-592`), not from the cached seam plus active events that the dispatch gate uses (`:607-619`). So strict mode can still disagree with the gate after a wildfire bump. Populate `smokeIndex`/`lightningWindow` from the same `currentWorkWindow` helper as F18-2 (cached seam + event), unconditionally when the seam exists. Regression: positive - with an active event, `observed.smokeIndex` equals the dispatch smoke; negative - without a seam the observed object keeps its current shape.

## F18-5 - Stale prompt caveat: "restartDelayHours has no consumer"

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md:55`;
  consumer at `src/farmbench/engine/scheduler/carry-over.ts:671-676` and
  `src/farmbench/engine/scheduler/index.ts:1642-1645`.
- **Why it matters:** The caveat misdirects an auditor toward a non-issue and
  hides the real gap (F18-4). `resumeAfterTick` is derived from
  `restartDelayHours` and enforced.
- **Exact fix:** Update the prompt's post-remediation note to say the delay is
  consumed, and point at F18-4 instead.
- **Regression scenarios:**
  - Positive: grep for `restartDelayHours` finds both the producer and the
    `resumeAfterTick` consumer.
  - Negative: no claim remains that the field is unused.
- **Re-verified:** `restartDelayHours` is consumed at `src/farmbench/engine/scheduler/carry-over.ts:671-676` and `resumeAfterTick` is enforced at `src/farmbench/engine/scheduler/index.ts:1642-1645`. The prompt caveat at `prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md:55` still says it has no consumer. (source-verified) The prompt is outside this pass's editable scope.

## F18-6 - Tool returns alert ids only; observation carries the messages

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/registry/work-windows.ts:56`
  (`alerts: workWindowAlerts(state).map((alert) => alert.id)`).
- **Why it matters:** An agent using the dedicated tool sees `workwindow:smoke`
  but not the index, severity or enabling tool; it must cross-read the
  observation tail.
- **Exact fix:** Return the full alert objects (id, message, severity,
  enablingTool).
- **Regression scenarios:**
  - Positive: the tool payload includes message and severity.
  - Negative: alert ids remain stable.
- **Re-verified:** `src/farmbench/tools/registry/work-windows.ts:56` still maps alerts to `alert.id` only; `workWindowAlerts` already carries message, severity and enabling tool (`src/farmbench/engine/work-windows.ts:390-407`). (source-verified)

## F18-7 - No work-window history or marginal-band alert

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/work-windows.ts:374-408`
  (`workWindowAlerts`) and `:72-74` (`WorkWindowState` holds only `today`).
- **Why it matters:** The marginal band (35-54) is shown in the verdict but
  raises no alert, and there is no "reopened" signal, so the agent cannot react
  before or after a closure.
- **Exact fix:** Persist the previous day and emit `workwindow:marginal` and
  `workwindow:reopened` alerts on band transitions.
- **Regression scenarios:**
  - Positive: a day moving 50 -> 60 raises a marginal then a closed alert.
  - Negative: a stable open day raises nothing.
- **Re-verified:** `WorkWindowState` still holds only `today` (`src/farmbench/engine/work-windows.ts:72-74`) and `workWindowAlerts` (`:374-408`) emits nothing for the 35-54 marginal band. (source-verified)

## New findings (enhancement pass)

### NEW-01 [Low] - Positional trafficability is ignored by the spray verdict

- **Evidence class:** source-verified.
- **File / symbol:** `src/farmbench/engine/work-windows.ts:189-200` (`assessWorkWindow`), called positionally at `src/farmbench/tools/registry/work-windows.ts:48` and `src/farmbench/tools/registry-work-orders.ts:653-657`.
- **Why:** The second positional parameter `trafficable` feeds the harvest and outdoor verdicts, but the spray verdict reads only `resolvedOptions.sprayTrafficable ?? true`. Callers that pass trafficability positionally therefore get `spray: open/OK` on an untrafficable field. `manage_work_windows action=read fieldId=...` is documented to supply field trafficability this way (`lat.md/weather.md`), so the read can tell an agent spraying is fine while dispatch (which passes `sprayTrafficable`) refuses the order. Harvest and outdoor correctly show the block, so the inconsistency is visible only if the agent compares verdicts.
- **Fix:** Default `sprayTrafficable` from the positional `trafficable` (or make the positional parameter an options object at both call sites) so all three verdicts share the same trafficability input. Regression: positive - a frozen untrafficable field returns `TRAFFICABILITY` for spray, harvest and outdoor in the read and the create-order gate; negative - a trafficable field returns the same verdicts as today and the `trafficOverride` path still opens the gate.

## Enhancement pass summary

- F18-1 - **Confirmed** (High); fix improved to preserve `workWindowForDay` purity and note the golden-replay impact.
- F18-2 - **Corrected** (High, scope): also affects the create-order gate, the night-work gate and the alert path.
- F18-3 - **Confirmed** (Medium).
- F18-4 - **Corrected** (Medium): strict mode still uses a different source than the gate.
- F18-5 - **Confirmed** (Low); the prompt caveat cannot be edited in this pass.
- F18-6 - **Confirmed** (Low).
- F18-7 - **Confirmed** (Low).
- NEW-01 - **New** (Low).
- Invalidated/superseded: none. Needs-runtime: the fixed-seed P&L comparison (runtime not re-probed).

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F18-1 | High | OPEN | `work-windows.ts:105-113` still draws smoke uniformly (0-100) independent of season/fire; documented at `lat.md/weather.md#Work windows` but uncalibrated. No register fix. |
| F18-2 | High | OPEN | `tools/registry/work-windows.ts:48` still calls `assessWorkWindow(state, trafficable)` with no events/tick; dispatch passes them at `scheduler/index.ts:614-618`. No register fix. |
| F18-3 | Medium | OPEN | `work-windows.ts:94-121` still reads only the `weather.ops` stream, not the day's weather or convective intensity. No register fix. |
| F18-4 | Medium | OPEN | `scheduler/index.ts:587-593` still gates observed smoke/lightning on the strict flag, and strict mode re-draws `workWindowForDay` instead of the cached seam plus events. No register fix. |
| F18-5 | Low | DEFERRED | Prompt caveat at `prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md:55` is stale; `restartDelayHours` is consumed at `carry-over.ts:671-676`. Prerequisite is the prompt update, outside this pass's editable scope. |
| F18-6 | Low | OPEN | `tools/registry/work-windows.ts:56` still returns alert ids only; messages live in `workWindowAlerts`. No register fix. |
| F18-7 | Low | OPEN | `work-windows.ts:72-74` still stores only `today`; no marginal-band or reopened alert. No register fix. |
| NEW-01 | Low | OPEN | `work-windows.ts:200,221-227` spray verdict uses `sprayTrafficable ?? true`, ignoring the positional `trafficable` that harvest/outdoor honour. No register fix. |
<!-- closure-pass:end -->