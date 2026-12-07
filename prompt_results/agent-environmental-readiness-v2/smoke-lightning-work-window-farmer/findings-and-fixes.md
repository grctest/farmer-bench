# Findings and fixes - 18 smoke-lightning-work-window

Ranked Critical / High / Medium / Low. Counts: **Critical 0, High 2, Medium 2, Low 3**.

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

## F18-2 - Tool read omits active events, disagreeing with the dispatch gate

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

## F18-4 - Smoke/lightning omitted from observed resume conditions unless strict flag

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
