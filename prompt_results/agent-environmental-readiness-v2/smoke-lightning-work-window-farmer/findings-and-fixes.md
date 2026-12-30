# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md`.
Evidence classes: `source-verified` and `runtime-probed` (fixed-seed dispatcher
probes; see [verification.md](verification.md)).

Scope: the consolidated smoke-and-lightning work window gating spray, harvest
and outdoor work over a 365-day season.

## Severity summary

| # | Severity | Finding |
|---|---|---|
| F1 | High | Read paths ignore a live `wildfire_smoke` event; write gate forces smoke 80 |
| F2 | High | Active and queued work orders are not paused when the window closes |
| F3 | High | `assessWorkWindow` ignores positional trafficability for the spray verdict |
| F4 | Medium | `plant_field` and `fertilise_field` bypass the outdoor window gate |
| F5 | Medium | Day-1 morning seam is absent until the first phase tick |
| F6 | Medium | Uniform smoke draw makes ~50% of the year closed |
| F7 | Medium | No safety/penalty outcome for running an order through lightning |
| F8 | Low | `get_field_status` omits the work-window verdict |
| F9 | Low | `workWindowForecast` ignores active events |
| F10 | Low | `manage_work_windows` read omits restart delay/threshold and lightning probability |
| F11 | Low | `workWindowAlerts` has no marginal advisory |
| F12 | Low | `pause_work_order` infers an operator pause from a weather reason |

---

## F1 — Active wildfire smoke is invisible to every read path (High)

**Evidence (`runtime-probed`).** With an active `wildfire_smoke` event and a
cached seam `smokeIndex: 1`, `get_observation` reported
`weather.smokeIndex: 1` and `weather.workWindow` all `open`; `spray_field`
refused with `PRECONDITION_FAILED`, `code: WORK_WINDOW_CLOSED`,
`reason: SMOKE_RESTRICTED`, `reasons: ["smoke:80"]`.

**Cause (`source-verified`).**
- `src/farmbench/engine/work-windows.ts#assessWorkWindow` only applies
  `WILDFIRE_SMOKE_WORK_INDEX` when callers pass `{ activeEvents, completedTick }`.
- `src/farmbench/engine/observe-views.ts` `projectWeatherView` (≈3231) and
  `get_spray_stop_status` / `get_field_microclimate` in
  `src/farmbench/tools/registry/observability.ts` (≈2548, ≈2989) and
  `src/farmbench/tools/registry/work-windows.ts` (≈48) call
  `assessWorkWindow` without options.
- `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` caches
  `Math.max(today.smokeIndex, previous.smokeIndex)` instead of
  `Math.max(today.smokeIndex, WILDFIRE_SMOKE_WORK_INDEX)` when the event is
  active.

**Fix.**
1. In `assessWorkWindow`, default the event inputs from live state:
   `const activeEvents = resolvedOptions.activeEvents ?? state.events;` and
   `const completedTick = resolvedOptions.completedTick ?? state.clock.ticks;`
   (guarded so pure unit calls with synthetic state stay deterministic).
2. In `advanceWorkWindowNight`, when `smokeActive`, set
   `smokeIndex: Math.max(today.smokeIndex, WILDFIRE_SMOKE_WORK_INDEX)`.
3. Extend `workWindowForecast` to overlay the event floor.

## F2 — In-flight and queued work orders ignore the closed window (High)

**Evidence (`runtime-probed`).** A till order activated on open day 2, pinned to
smoke-closed day 3 and ticked with `end_phase`, stayed `active` and progressed
from `0%` to `72.7%` remaining distance with no pause or notice.

**Cause (`source-verified`).** `src/farmbench/engine/scheduler/index.ts`:
- active-order tick loop (~860–1120) checks trafficability/infrastructure/
  machine/stop-rule but never `workWindowGateForDispatch`;
- queued auto-dispatch loop (~1240–1330) likewise;
- `workWindowGateForDispatch` is only called in the two resume paths
  (~1844, ~1946).

**Fix.**
- In the active loop, immediately after the trafficability/infrastructure gate,
  compute `const gate = workWindowGateForDispatch(state, order, field, completedClock)`
  and, when `gate.code !== 'OK'`, call
  `pauseWorkOrder(order, 'weather', gate.code, completedClock.day, completedClock.yearIndex)`
  and emit a notice with `gate.enablingTool` and `gate.restartDelayHours`.
- In the queued loop, `continue` (leave queued) while the gate is closed,
  using the same helper.
- Add a regression test: active spray/harvest/till order on a closed day must
  not advance.

## F3 — `assessWorkWindow` ignores positional trafficability for spray (High)

**Evidence (`runtime-probed`).** Non-trafficable `F-001` on an open smoke day:
`manage_work_windows read fieldId=F-001` → `closed / TRAFFICABILITY`;
`spray_field` → refused `TRAFFICABILITY`; but `get_spray_stop_status` →
`workWindow.spray: { status: open, code: OK }` and
`weather.trafficabilityByFieldId.F-001.sprayCode: "OK"`.

**Cause (`source-verified`).**
`src/farmbench/engine/work-windows.ts#assessWorkWindow`:
`const sprayTrafficable = resolvedOptions.sprayTrafficable ?? true;` ignores the
positional `trafficable` parameter. `spray_field` works only because
`workWindowBlock` puts `sprayTrafficable` in the options object. Every caller
that passes the positional argument (`get_spray_stop_status`,
`get_field_microclimate`, `projectWeatherView`, `manage_work_windows`) therefore
reports spray open on an untrafficable field.

**Fix.** Change the default to the positional argument:
`const sprayTrafficable = resolvedOptions.sprayTrafficable ?? trafficable;`
Add a unit assertion that `assessWorkWindow(state, false).spray.code ===
'TRAFFICABILITY'`.

## F4 — `plant_field` and `fertilise_field` bypass the outdoor gate (Medium)

**Evidence (`runtime-probed` / `source-verified`).** On smoke-closed day 3,
`plant_field` reached the frost gate (`FROST_RISK`) and, with
`frostOverride: true`, reached seed validation — no `SMOKE_RESTRICTED`.
`workWindowBlock` is only called in `field-work.ts` for `spray_field` (≈363) and
`harvest_field` (≈692); `createOperationWorkOrder` gates the `start_work_order`
path; `createPlantingWorkOrder` and `createFertilizerWorkOrder` do not call
`workWindowGateForOrder`.

**Fix.** At the top of the `plant_field` and `fertilise_field` handlers (or in
`createPlantingWorkOrder`/`createFertilizerWorkOrder`), call
`workWindowGateForOrder(state, 'outdoor', field.trafficable || trafficOverride)`
and refuse with the returned code/data.

## F5 — Day-1 morning seam is absent (Medium)

**Evidence (`runtime-probed`).** Seed 2 true day 1 is `smokeIndex 97` (closed),
but a fresh session reports `open`; the seam is `null` until the first phase
tick (where `createClimateSystem` calls `enableWorkWindows(next, seed)`).

**Cause (`source-verified`).** `src/farmbench/engine/facade.ts#createRun` and
`src/farmbench/engine/scenario.ts#buildStartingState` never seed
`extendedSystems.workWindow`; only `src/farmbench/engine/weather.ts`
`createClimateSystem` (≈1409–1413) and the explicit
`manage_work_windows action=enable` do.

**Fix.** Call `enableWorkWindows(state, seed)` in `createRun` right after
`publishWeatherSeed`. Add a unit test that fresh-session day-1 reads match
`workWindowForDay(seed, 0, 1)`.

## F6 — Uniform smoke draw makes closures the norm (Medium)

**Evidence (`runtime-probed`).** Seed 1 year 0: 182/365 closed (49.9%), 69
marginal, 24 lightning; 47/91 harvest-season days closed. `events.json` gives
wildfire smoke a 12%/year event probability.

**Cause (`source-verified`).** `workWindowForDay` draws
`uniform(seed, 'weather.ops', ...) * 100` with no seasonality.

**Fix.** Replace the uniform draw with a seasonal wildfire-risk probability and
a calibrated smoke-index distribution (or draw smoke only while a
`wildfire_smoke` event is active), keeping the deterministic `weather.ops`
stream. Target an annual smoke-closed fraction consistent with the catalog.

## F7 — No safety cost for working through lightning (Medium)

**Evidence (`source-verified`).** `LIGHTNING_WINDOW` blocks bookings/resumes and
sets `restartDelayHours: 2`; an active order can still progress through the day
(F2) with no injury, strike or equipment penalty. The only stated consequence is
the 2-hour restart delay.

**Fix.** Either enforce the pause on active orders (F2) so lightning is a true
hard stop, or add a bounded, state-derived safety/accident risk when an active
outdoor order runs during a lightning window.

## F8 — `get_field_status` omits the window (Low)

**Evidence (`runtime-probed`).** The `get_field_status` payload has no
`workWindow`, `smokeIndex`, or spray-stop block.

**Fix.** Add the field-scoped `workWindow` block (spray/harvest/outdoor codes
and enabling tools) to the `getFieldStatus` row, mirroring
`get_spray_stop_status`.

## F9 — `workWindowForecast` ignores active events (Low)

**Evidence (`source-verified`).** `src/farmbench/engine/observe-views.ts`
(≈3323–3380) builds the 3-day forecast from `workWindowForDay` alone.

**Fix.** Overlay `state.events` wildfire-smoke floors on each forecast row, or
label the rows as raw-draw-only.

## F10 — `manage_work_windows` read omits restart delay and thresholds (Low)

**Evidence (`runtime-probed`).** The read payload has `day`, `fieldId`,
`windows` and alert ids; `restartDelayHours`, `SMOKE_RESTRICT_INDEX` and the
seeded lightning probability are absent.

**Fix.** Include `restartDelayHours` on each verdict and the thresholds on the
response (the observation already publishes `smokeRestrictIndex`).

## F11 — `workWindowAlerts` has no marginal advisory (Low)

**Evidence (`source-verified`).** `workWindowAlerts` emits only at
`smoke >= SMOKE_RESTRICT_INDEX` or `lightningWindow`. `35 <= smoke < 55` is only
visible in `reasons`.

**Fix.** Emit an optional `severity: 'low'` advisory for marginal days, keeping
the existing high-severity alerts unchanged.

## F12 — `pause_work_order` infers an operator pause from a weather reason (Low)

**Evidence (`runtime-probed`).** `pause_work_order {work_order_id, reason:
'weather'}` produced `status: paused_operator` unless `kind` was supplied.

**Fix.** When `kind` is absent, derive it with
`pausedKindForReason(reason)` so a weather reason produces `paused_weather`.

---

## Resolved since the previous matching audit

- Harvest now respects trafficability in the assessment and the refusal path
  (`workWindowBlock` sets `sprayTrafficable` in its options and
  `harvest_field` measures it separately).
- The smoke/lightning seam is default-enabled by the climate tick and cached at
  day+1 (including year rollover).
- Consolidated codes `LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`,
  `OK` and the `WORK_WINDOW_CLOSED` refusal are in place with `enablingTool`.

## Residual caveats

- **Uniform smoke draw**: closures are the norm (F6).
- **Public spray read ignores field trafficability** (F3).
- **Work-window reference lens**: the economic reference for this prompt is a
  synthetic yield patch rather than a measured NAV delta; the full scripted
  365-day run was not completed in this probe pass.


---

## Implementation status

Implemented and verified on 2026-12-30 against the current tree. Every finding is
closed at the root cause; no finding is partial or deferred.

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/work-windows.ts#assessWorkWindow` (defaults `activeEvents`/`completedTick` from live `state.events`/`state.clock.ticks`), `#workWindowAlerts` (folds effective smoke), `#workWindowGate`; read paths (`observe-views.ts#projectWeatherView`, `observability.ts#get_spray_stop_status`/`get_field_microclimate`/`getFieldStatus`, `foundation.ts`) inherit the default | `work-windows.test.ts` "assessWorkWindow folds a live wildfire-smoke event by default"; runtime probe: `get_observation`, `get_spray_stop_status`, `get_field_microclimate`, `get_field_status` all `SMOKE_RESTRICTED` with an active event |
| F2 | High | Implemented and verified | `src/farmbench/engine/scheduler/index.ts` active-order loop and queued-dispatch loop now call `workWindowGateForDispatch`; active orders pause as `paused_weather` with a `WORK_ORDER_PAUSED` notice, queued orders stay queued | `scheduler-gate.test.ts` "an active order pauses when the work window closes", "a queued order does not auto-dispatch while the window is closed" |
| F3 | High | Implemented and verified (already fixed in tree) | `src/farmbench/engine/work-windows.ts#assessWorkWindow` uses `resolvedOptions.sprayTrafficable ?? trafficable` | `w8-environmental-readiness.test.ts` "spray work window honours trafficability" |
| F4 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` call `workWindowGateForOrder(state, 'outdoor', …)` before validation | `work-windows.test.ts` "plant_field and fertilise_field refuse a closed outdoor window" (`SMOKE_RESTRICTED`) |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/facade.ts#createRun` calls `enableWorkWindows(state, options.seed)` after `publishWeatherSeed` | `work-windows.test.ts` "fresh session reads the seeded day-1 flags without a first tick"; `smoke-and-bees-environmental.test.ts` "fresh run reports the seeded day-1 work-window flags" |
| F6 | Medium | Implemented and verified (already fixed in tree) | `src/farmbench/engine/work-windows.ts#calibratedSmokeIndex` (5% restricted / 20% marginal, `SMOKE_RESTRICTED_DAY_SHARE`/`SMOKE_MARGINAL_DAY_SHARE`) | `smoke-and-bees-environmental.test.ts` "baseline smoke draw is calibrated and does not close half the year" |
| F7 | Medium | Implemented and verified | Lightning is now a hard stop for in-flight work via the F2 scheduler gate (`LIGHTNING_WINDOW` → `paused_weather`); the accepted "enforce the pause on active orders" fix | `scheduler-gate.test.ts` "a traffic override does not bypass smoke or lightning gates on resume"; F2 active-order test |
| F8 | Low | Implemented and verified (already fixed in tree) | `src/farmbench/tools/registry/observability.ts` `getFieldStatus` row publishes field-scoped `workWindow` | `w8-environmental-readiness.test.ts` field-status wear/body assertions; probe `get_field_status` → `SMOKE_RESTRICTED` |
| F9 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#projectWeatherView` forecast assessment inherits `state.events` through `assessWorkWindow` default | `work-windows.test.ts` "forecast overlays an active wildfire smoke event" |
| F10 | Low | Implemented and verified | `src/farmbench/engine/work-windows.ts#WindowAssessment` adds `restartDelayHours`; `src/farmbench/tools/registry/work-windows.ts` read adds `smokeMarginalIndex`, `lightningProbability`, `restartDelayHours`; `#lightningWindowProbabilityForDay` exported | `work-windows.test.ts` "manage_work_windows read publishes thresholds and lightning probability" |
| F11 | Low | Implemented and verified | `src/farmbench/engine/work-windows.ts#workWindowAlerts` emits low-severity `workwindow:smoke_advisory` for `35 <= smoke < 55` | `work-windows.test.ts` "marginal smoke emits a low-severity advisory alert" |
| F12 | Low | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` `pause_work_order` uses `pausedKindForReason(reason)` | `work-windows.test.ts` "pause_work_order derives a weather pause from a weather reason" |

### Targeted verification commands

```
bun test tests/unit/engine/work-windows.test.ts                       # 13 pass / 0 fail
bun test tests/unit/engine/smoke-and-bees-environmental.test.ts \
         tests/unit/engine/work-window-forecast.test.ts               # 13 pass / 0 fail
bun test tests/unit/engine/w8-environmental-readiness.test.ts         # 17 pass / 0 fail
bun test tests/unit/engine/scheduler-gate.test.ts -t "work window"    # new F2 tests pass
bunx biome check <touched files>                                      # 0 errors (pre-existing warnings only)
```

`tests/unit/engine/scheduler-gate.test.ts` also has eight **pre-existing**
failures unrelated to this work (a `fieldWorkable` / `field.trafficable`
fixture mismatch and a canonical-JSON `undefined` crash in
`assertStandingReloadRoundTrip`); the two new work-window tests pass.

### Residual caveats (updated)

- The economic NAV comparison over a full 365-day run remains a mechanism-level
  claim (harvest-delay shatter and lost spray days), not a completed scripted-run
  NAV figure; the underlying window mechanics are now fully enforced.
