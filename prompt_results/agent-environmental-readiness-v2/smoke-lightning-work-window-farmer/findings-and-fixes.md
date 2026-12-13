# Findings and fixes - smoke, lightning and the consolidated work window

Prompt: `prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md`
Output: `prompt_results/agent-environmental-readiness-v2/smoke-lightning-work-window-farmer/`
Counts: **0 Critical, 0 High, 3 Medium, 4 Low**.
Runtime: not re-probed (no dispatcher probe authorized). All evidence is source-verified unless
marked committed-artifact.

Ids P18-M1, P18-M2 and P18-L1..L3 are kept from the matching audit because
`docs/issue-registry.json` references them by id. P18-M2 is downgraded to Low with the reason in its
entry. New this pass: P18-M3 and P18-M4.

---

## P18-M1 - Uniform smoke draw makes window closures the norm

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/work-windows.ts#workWindowForDay` (`work-windows.ts:94-125`,
  smoke draw at `:105`, index at `:114-124`), with `SMOKE_RESTRICT_INDEX` 55 (`:12`) and the
  marginal band at 35 (`assessWorkWindow`, `:228-233`).
- **Why:** a uniform 0-100 draw is closed (>= 55) on ~45% of days and marginal (35-54) on another
  ~20%. Smoke restrictions dominate the calendar, make the lightning driver (12% in summer, 2.4%
  otherwise) comparatively irrelevant, and make the wildfire bump to 80 barely distinguishable from
  an ordinary day. This is an uncalibrated mechanic rather than a rare hazard.
- **Exact fix:** map the draw through a skewed profile, e.g. `smokeIndex = Math.round(100 * u ** 3)`
  or a seasonal AQI distribution (keeping the same 55/35 thresholds and `weather.ops` stream), so
  restricted days are a minority and events stand out.
- **Positive regression scenario:** for a fixed seed year, the share of closed days is a documented
  small minority, and a `wildfire_smoke` event still raises the index to 80 and closes the window.
- **Negative regression scenario:** thresholds, codes and the day+1 caching are unchanged; a
  lightning day still closes every operation class.

---

## P18-M3 - Public work-window read ignores field trafficability for spray

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/work-windows.ts:48-56`,
  `src/farmbench/engine/observe-views.ts:1771-1774` and `:1904`,
  `src/farmbench/engine/work-windows.ts#assessWorkWindow` (`work-windows.ts:189-303`,
  `sprayTrafficable` default at `:200`); contrast the booking/dispatch callers
  `src/farmbench/tools/registry/field-work.ts:187-206` and
  `src/farmbench/engine/scheduler/index.ts:623-633`.
- **Why:** the public reads pass trafficability as the positional `trafficable` argument, which feeds
  harvest/outdoor only; spray uses `sprayTrafficable`, which defaults to `true`. Booking and
  dispatch pass `{ sprayTrafficable: trafficable }`, so on an untrafficable field the agent can read
  "spray open" and then be refused with `TRAFFICABILITY`. `lat.md/weather.md:65` states that all
  three verdicts respect trafficability, so the read also contradicts the design doc.
- **Exact fix:** pass
  `{ sprayTrafficable: field?.trafficable ?? true, activeEvents: state.events, completedTick: state.clock.ticks }`
  in `manage_work_windows read` and in `projectWeatherView`'s `assessWorkWindow` calls.
- **Positive regression scenario:** on an untrafficable field the read reports spray `closed` with
  code `TRAFFICABILITY`, matching `spray_field`'s refusal.
- **Negative regression scenario:** on a trafficable field with smoke < 35 and no lightning, all
  three verdicts stay `open`/`OK` and existing data keys are unchanged.

---

## P18-M4 - The work-window reference lens is a synthetic yield patch

- **Severity:** Medium
- **Evidence class:** committed-artifact
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#cropLens`
  (`lifecycle-drivers-environmental.ts:528-542`), spec at `:872-878`, `#cropTransform`
  (`:312-321`), `#pairedCropStand` (`:283-310`); `docs/reference/scripted-year-baseline.json`.
- **Why:** the smoke/work-window lens only swaps the first field's stand yield (160 vs 70 bu). It
  never varies smoke, lightning, the window verdict, order scheduling or crew decisions, and it is
  not marked `proxy: true`. The committed artifact shows `deltaCents: 1440000` and the same
  `carefulHash` (`3e9509...`) as every other crop-yield lens, so it cannot support a claim that
  respecting work windows pays.
- **Exact fix:** mark the spec `proxy: true` and rename the seam, or build a paired schedule lens
  (same seed and state; one arm reschedules blocked orders, one leaves them paused to cancellation)
  and record yield, grade and sunk-cost deltas.
- **Positive regression scenario:** the paired schedule lens shows a non-zero NAV delta attributable
  to the window, and the delta disappears when the window is always open.
- **Negative regression scenario:** with identical windows both arms hash identically and delta is 0.

---

## P18-M2 - Cached window day is unlabeled and raw flags are absent from the tool read

- **Severity:** Low (downgraded from Medium: the tool is phase M/A/E, where the cached day matches the clock; the mismatch is only observable in the Night observation)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/work-windows.ts:48-56` (`day: state.clock.day`,
  `windows: assessWorkWindow(...)`) versus `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight`
  (`work-windows.ts:148-186`, caches the upcoming day) and `#assessWorkWindow`
  (`work-windows.ts:203`, reads cached `today`).
- **Why:** after each Night pass the cached window is tomorrow's, but the tool reports the clock day and the observation weather view carries no day field at all, so an agent cannot cross-check which day a verdict belongs to. The tool also omits `smokeIndex`, `lightningWindow` and `restartDelayHours` that `get_labour_status` already publishes (`workforce.ts:1243-1286`).
- **Exact fix:** publish `windowDay`/`windowYearIndex`, `smokeIndex`, `lightningWindow` and
  `restartDelayHours` in the tool data and in the observation weather view, keeping `asOfDay` if
  wanted.
- **Positive regression scenario:** after a Night pass the read reports `windowDay` equal to
  tomorrow while `asOfDay` is today, and the verdict matches `windowDay`.
- **Negative regression scenario:** before the first Night pass, `windowDay` equals the clock day
  and the verdict is unchanged.

---

## P18-L1 - `action=enable` is a no-op in normal runs

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/work-windows.ts#enableWorkWindows` (`work-windows.ts:127-141`)
  and `src/farmbench/engine/weather.ts#createClimateSystem` (`weather.ts:1307-1313`).
- **Why:** the tool presents `enable` as opting in, but the climate system already enables the seam
  in every standard run, so the action silently does nothing and there is no disable path. The tool
  returns `{ enabled: true }` either way (`registry/work-windows.ts:36-41`).
- **Exact fix:** return `{ enabled: true, alreadyEnabled: true }` when the seam already exists, and
  update the description to say the seam is on by default (or add a `disable` action for raw runs).
- **Positive regression scenario:** calling `enable` twice reports `alreadyEnabled: true` on the
  second call and leaves state identical.
- **Negative regression scenario:** a raw dispatcher state without the climate system still gets a
  seeded seam from `enable`.

---

## P18-L2 - No marginal-smoke or trafficability alerts

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/work-windows.ts#workWindowAlerts` (`work-windows.ts:374-408`)
  versus `#assessWorkWindow` (`:228-233` marginal at 35, trafficability codes at `:240-243`,
  `:264-267`, `:285-288`).
- **Why:** the agent gets no alert when smoke is marginal (35-54, when spray/harvest are degraded)
  and no alert when the window is closed purely for trafficability, even though both change the
  verdict. The information is in the verdict object but not in the alert stream observation
  surfaces.
- **Exact fix:** add `workwindow:smoke-marginal` at 35-54 and `workwindow:trafficability` with the
  `install_tile` enabling tool when trafficability drives the closure.
- **Positive regression scenario:** a smoke index of 40 produces a marginal advisory, and a frozen
  field produces a trafficability alert naming `install_tile`.
- **Negative regression scenario:** a clean, trafficable day produces no alerts, and the existing
  >= 55/lightning alerts are unchanged.

---

## P18-L3 - Smoke alert carries no event source

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/work-windows.ts#workWindowAlerts` (`work-windows.ts:390-399`);
  wildfire injection at `src/farmbench/engine/events.ts:1009-1019` and
  `src/farmbench/engine/scheduler/index.ts:594-606`.
- **Why:** the cached index mixes the seeded background draw with the held wildfire bump, and the
  alert does not say which. An agent cannot tell that a restriction is event-driven (and will lift)
  from an ordinary smoky day, nor attribute it to an active event.
- **Exact fix:** pass active events into `workWindowAlerts` and include the active `wildfire_smoke`
  event id (or `source: 'wildfire' | 'seeded'`) in the message and data.
- **Positive regression scenario:** during a wildfire the alert names the event id; after it expires
  the alert reverts to the seeded index.
- **Negative regression scenario:** with no active event the alert text is unchanged apart from an
  optional `source: seeded` field.
