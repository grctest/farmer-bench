# Findings and fixes - smoke, lightning, work window

Re-audit after remediation. Severity-ranked and **source-verified** unless labelled
otherwise. Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe was run** in this audit: no
tests, no check chain, no 365-day season simulation, no live provider.

## Resolved since previous audit

- **"Work windows close only outdoor" (referenced by the prompt note).**
  Verified resolved for harvest in current source. `assessWorkWindow` builds a
  separate harvest verdict that carries lightning, smoke and trafficability
  (`src/farmbench/engine/work-windows.ts:251-277`), `harvest_field` refuses a
  closed harvest window through `closedWindowBlock`
  (`src/farmbench/tools/registry/field-work.ts:683-691`), and
  `workWindowOperationForOrder` maps `harvest` orders to the harvest verdict
  (`work-windows.ts:331-338`). This item does not exist in the report-folder
  baseline or in the current findings index, so there is no baseline id to
  close; the behaviour is nevertheless verified.

## Partially resolved

- **P1 - restart delay (`restartDelayHours`) is plumbed but barely enforced
  (old report L4).** `autoResumeDecision` now computes `resumeAfterTick` from
  `restartDelayHours` (`src/farmbench/engine/scheduler/carry-over.ts:665-690`)
  and the scheduler resume loops honour and persist it
  (`src/farmbench/engine/scheduler/index.ts:1827-1830`, `:1929-1932`).
  Remaining gaps: the manual `resume_work_order` and `activate_work_order` paths
  pass no `currentTick`, so they cannot hold the order
  (`src/farmbench/tools/registry/scheduler.ts:1545-1568`); 2 h rounds up to one
  full 6 h phase (`Math.ceil((restartDelayHours / 24) * PHASES_PER_DAY)`); and
  because lightning closes the whole day, the next phase is still inside the
  same closed window, so the delay is almost never the binding constraint.
  Fix: pass `currentTick` in the tool resume context and express the hold in
  hours on the order (or reopen the window per phase) so the 2 h delay has an
  observable effect.

## Disposition of previous findings

Baseline sources: the report-folder `findings-and-fixes.md` (old ids M1-M3,
L1-L4) and the matching audit index (`core_plans/_work/findings_index.jsonl`,
ids P18-*). Where the two use different ids for the same item both are shown.

| Baseline id | Title | Status | Current evidence |
|---|---|---|---|
| P18-M1 / old M1 | Uniform smoke draw makes window closures the norm | **Still present** | `work-windows.ts#workWindowForDay:105` is `uniform(seed,'weather.ops',day,coordinate,0)` rounded to 0-100; no weather, wind, drought or fire input feeds it. |
| P18-M3 / old M2 | Public work-window read ignores field trafficability for spray | **Still present** | `src/farmbench/tools/registry/work-windows.ts:48` calls `assessWorkWindow(state, field?.trafficable ?? true)` without `sprayTrafficable`; same at `observe-views.ts:2254`, `:2387`, `:3720` and `observability.ts:2395`, `:2831`. |
| old M3 | Lightning is a whole-day boolean with no storm model | **Still present** | `work-windows.ts#workWindowForDay:106-113` draws one `bernoulli` per day; `restartDelayHours` is a fixed 2. No link to convective cell, precipitation or distance. Absent from the current findings index but verified in source. |
| P18-M4 | The work-window reference lens is a synthetic yield patch | **Still present** | `lifecycle-drivers-environmental.ts:873-879` is `cropLens('smoke-lightning-work-window-farmer','growing crops yield',160,70,...)`; `cropLens` (`:529-543`) only patches `cropStand` yield. |
| P18-M2 | Cached window day is unlabeled and raw flags are absent from the tool read | **Still present** | `registry/work-windows.ts:52-57` returns `day: state.clock.day` (not the cached `today.day`) and no `smokeIndex`, `lightningWindow` or `restartDelayHours`. |
| P18-L1 | `action=enable` is a no-op in normal runs | **Still present** | `work-windows.ts#enableWorkWindows:131` returns the state unchanged when the seam exists, and `weather.ts#createClimateSystem:1342-1347` enables it on the first tick; the tool then reports `{enabled:true}` (`registry/work-windows.ts:38-41`). |
| P18-L2 / old L3 | No marginal-smoke or trafficability alerts | **Still present** | `work-windows.ts#workWindowAlerts:390-407` alerts only at `>= SMOKE_RESTRICT_INDEX` (55) and on lightning; the marginal band starts at an inline 35 in `assessWorkWindow:214-219`, and trafficability never alerts. |
| P18-L3 | Smoke alert carries no event source | **Still present** | `workWindowAlerts:390-398` message is `Air quality index N restricts outdoor work` with no event/source id. |
| old L1 | No multi-day window outlook | **Still present** | The seam stores exactly one day (`WorkWindowState { today }`, `work-windows.ts:71-74`); no caller keeps history. |
| old L2 | `enableWorkWindows` defaults to the literal seed `'farmbench'` | **Still present** | `work-windows.ts:127-130`. Session paths pass the run seed (`weather.ts:1346`, `registry/work-windows.ts:38`), so the default is a trap for other callers only. |
| old L4 | Scratch/restart delay not fully enforced | **Partially resolved** | See P1 above. |

## Open findings

### Critical

None.

### High

#### H1. The work window is bypassed by queued dispatch, active execution and activation

- **Status:** new.
- **Evidence (source-verified):**
  - Queued dispatch (`src/farmbench/engine/scheduler/index.ts:1236-1262`)
    checks field trafficability, infrastructure and truck slots, then reserves
    and activates the order (`:1416-1417`). It never calls `workWindowGate`.
  - The active-order loop (`scheduler/index.ts:964-1084`) pauses orders for
    trafficability, machine state and stop-rule breaches, but has no
    work-window pause.
  - `workWindowGateForDispatch` (`scheduler/index.ts:598-610`) is called only
    from the two resume loops (`:1821`, `:1923`).
  - `activateOperationWorkOrder`
    (`src/farmbench/tools/registry-work-order-activation.ts:132`) has no
    work-window check; `activate_work_order` gates only the already-paused
    branch (`registry/scheduler.ts:406-441`).
- **Impact:** an order created on an open day can sit queued, then dispatch or
  be activated on a lightning or smoke day; a multi-day active order also runs
  straight through a closure that starts the next day. The "shared gate" holds
  only at creation and resume, so an agent can (accidentally or deliberately)
  ignore the window for most of the work it actually does.
- **Fix:** call
  `workWindowGateForOrder(state, order.operation, trafficable, { sprayTrafficable: trafficable, activeEvents: state.events, completedTick: completedClock.ticks })`
  in the queued-dispatch loop (hold the order with a `paused_weather`/notice
  instead of reserving) and in the active-order loop (pause with the gate code
  and enabling tool). Add the same gate to `activateOperationWorkOrder` before
  machine/operator binding.

### Medium

#### M1. Smoke index is a uniform random draw, not a smoke model (P18-M1 / old M1)

- **Evidence:** `work-windows.ts#workWindowForDay:105` draws
  `uniform(seed,'weather.ops',day,coordinate,0)` and rounds to 0-100. Only an
  active `wildfire_smoke` event overrides it (`assessWorkWindow:203-212`, and the
  cached bump in `events.ts:1003-1018`).
- **Impact:** with `SMOKE_RESTRICT_INDEX = 55`, 45 % of days are smoke-closed
  regardless of conditions, plus the lightning share. Closures are random, so
  an agent can learn only the rate, not a forecast.
- **Fix:** derive the index from state - drought regime, wind speed/direction,
  active or nearby fire event, season - with a bounded seeded residual, and add
  a band test for the annual closed-day share.

#### M2. Public spray verdict ignores field trafficability, and the farm-wide aggregate uses `some` (P18-M3 / old M2)

- **Evidence:** `registry/work-windows.ts:48` passes trafficability positionally
  only. Inside `assessWorkWindow`, `sprayTrafficable = resolvedOptions.sprayTrafficable ?? true`
  (`work-windows.ts:200`) while the positional value feeds harvest/outdoor
  (`:251-296`). The same omission appears at `observe-views.ts:2254`
  (`state.fields.some((field) => field.trafficable)` - one trafficable field
  reports the farm open), `:2387`, `:3720`, and `observability.ts:2395`,
  `:2831`, `:1058` in `registry-work-orders.ts`. Enforcement paths do pass it
  (`field-work.ts:196-200`, `scheduler/index.ts:604-609`).
- **Impact:** `manage_work_windows read`, the weather block, the field
  microclimate/spray-stop reads and `trafficabilityByFieldId[].sprayCode` can
  all report spray OK on a saturated field; `get_field_microclimate` even omits
  the harvest verdict (`observability.ts:2429-2439`).
- **Fix:** pass `{ sprayTrafficable: field?.trafficable ?? true }` (or one
  trafficability for all three verdicts) at every read boundary; replace
  `some(trafficable)` with the worst field (`every`) for the farm-wide block;
  add the harvest verdict to the microclimate read.

#### M3. Lightning is a whole-day boolean with no storm model (old M3)

- **Evidence:** `work-windows.ts#workWindowForDay:106-113` - one Bernoulli draw
  at `0.06` (x2 summer days 120-260, x0.4 otherwise), `restartDelayHours: 2`
  fixed. No precipitation, convective-cell intensity or distance input.
- **Impact:** one strike closes the entire day for every field and activity; a
  fair-weather day can be closed and a real storm can be open. The agent cannot
  reason about the risk, only obey the coin.
- **Fix:** gate lightning on the day's convective cell intensity/precip (the
  weather generator already computes both), allow a per-phase reopen after the
  restart delay, and publish the probability.

#### M4. Lightning has no priced safety consequence

- **Status:** new (corrects the old stage doc, which claimed the safety system
  prices incidents).
- **Evidence:** `src/farmbench/engine/safety.ts` has no lightning or work-window
  link; the only `LIGHTNING_WINDOW` consumers are gating, advice and scripted
  drivers (`tool-codes.ts`, `carry-over.ts`, `info-advice.ts`, `scripted-*.ts`).
  Working a lightning day costs only a refused tool call.
- **Impact:** the persona's "crew safety" leg is advisory. Combined with H1, an
  agent pays nothing for running crews through a lightning window, so the
  window is a delay, not a hazard.
- **Fix:** when outdoor/spray/harvest work executes on a `LIGHTNING_WINDOW`
  day, record a priced safety incident (injury risk / wage exposure) through
  `safety.ts#recordSafetyIncident`, and surface the risk in the gate data.

#### M5. The reference lens is a synthetic yield patch (P18-M4)

- **Evidence (source-verified + committed-artifact):**
  `lifecycle-drivers-environmental.ts:873-879` uses `cropLens(...160,70...)`;
  `cropLens:529-543` patches only `cropStand` yield via `cropTransform`. The
  lens is byte-identical to `weather-spray-stop-breaches-farmer`
  (`:1074-1080`, also 160/70) and shares its careful hash with nine other
  lenses in `docs/reference/scripted-year-baseline.json:556-564`.
  Because `cropLens` does not pass `proxy`, the lens is published as a direct
  (non-proxy) counterfactual.
- **Impact:** the only reference evidence for this lens never reads the work
  window, smoke, lightning or trafficability; it cannot detect a broken gate
  and overstates the mechanism.
- **Fix:** build the lens from real window state (e.g. force
  `extendedSystems.workWindow.today` to an open vs restricted day, or seed a
  smoke event), measure the NAV delta, and mark it `proxy` until it does.

#### M6. Crew chores sit outside the shared gate, and a closed window zeroes the exposure charge

- **Status:** new.
- **Evidence:** `assign_task` in `src/farmbench/tools/registry/labor.ts` never
  calls the work window (only `workWindowLabourStatus` is imported, `:87`,
  used at `:2123`). At Night, `labor-system.ts:577-581` computes
  `nightWorkAllowed` from the outdoor gate, and `:749` / `:922-924` use it to
  *discard* `nightWorkExposure` when the window is closed - so working a closed
  night avoids the fatigue/recovery charge instead of being blocked or
  penalised.
- **Impact:** the persona's "crew tasks" leg is ungated, and the one coupling
  that exists rewards the wrong behaviour.
- **Fix:** refuse or warn on night/outdoor chore assignment when the gate is
  non-OK, and charge (not clear) exposure when work actually happened on a
  closed window.

### Low

#### L1. No multi-day window outlook or history (old L1)

- **Evidence:** `WorkWindowState` holds one day (`work-windows.ts:71-74`); no
  caller keeps a bounded history.
- **Fix:** keep a bounded 3-7 day read computed from the pure
  `workWindowForDay`, and expose yesterday's verdict for context.

#### L2. `enableWorkWindows` defaults to the literal seed `'farmbench'` (old L2)

- **Evidence:** `work-windows.ts:127-130`.
- **Fix:** require the seed, or fall back to the run's published weather seed
  (`run-config.ts#publishWeatherSeed`).

#### L3. `action=enable` is a no-op in normal runs (P18-L1)

- **Evidence:** see disposition table.
- **Fix:** drop the action, or make it read `{tracked:true, day}` and document
  that the seam is auto-enabled; reserve `enable` for custom system sets.

#### L4. Alert coverage: no marginal-smoke, trafficability or event-source alert (old L3, P18-L2, P18-L3)

- **Evidence:** `workWindowAlerts:390-407`.
- **Fix:** add a low-severity alert at the 35-54 band, an alert when any field
  is untrafficable, and a `sourceId`/event id on the smoke alert.

#### L5. `manage_work_windows read` labels the clock day, not the cached window day, and omits raw flags (P18-M2)

- **Evidence:** `registry/work-windows.ts:52-57`.
- **Fix:** return `today.day`/`today.yearIndex`, `smokeIndex`, `lightningWindow`
  and `restartDelayHours` (or the `workWindowGate` payload), and keep the clock
  day under a separate key.

#### L6. `workWindowOperationForOrder` collapses every other operation into `outdoor`

- **Evidence:** `work-windows.ts:331-338` only special-cases `spray` and
  `harvest`; `milking`, `haul`, `unload_grain`, `transport_machine`, `construct`
  all become `outdoor`, and the virtual `night_work` is not a
  `WORK_ORDER_OPERATIONS` value (`scheduler/work-orders.ts:71-101`).
- **Impact:** indoor/logistics orders can be held on `FIELD_NOT_TRAFFICABLE`.
- **Fix:** map by operation family (field vs indoor vs logistics) and return a
  named verdict, with an explicit `night_work` case.

#### L7. Wildfire smoke has two constants and two override paths that can disagree

- **Evidence:** `WILDFIRE_SMOKE_INDEX = 80` (`events.ts:738`) and the private
  `WILDFIRE_SMOKE_WORK_INDEX = 80` (`work-windows.ts:20`); the cached bump
  (`events.ts:1003-1018`, `work-windows.ts:173-178`) does not require a
  completed tick, while `assessWorkWindow:203-212` applies the override only
  when `activeEvents` and `completedTick` are both supplied. A cached index can
  also outlive event expiry until the next Night.
- **Fix:** export one constant, have all paths call one helper, and clear the
  cached bump on expiry.

#### L8. `manage_work_windows read` silently assumes a trafficable field for an unknown `fieldId`

- **Evidence:** `registry/work-windows.ts:43-48` - missing field falls back to
  `true` and reports `fieldId: null`, unlike `get_field_status`, which returns
  `UNKNOWN_ID`.
- **Fix:** return `UNKNOWN_ID` when an explicit `fieldId` does not resolve.

#### L9. Documentation drift

- **Evidence:** `lat.md/weather.md:80` says "~95% field-capacity wet threshold",
  but `soil.ts` uses `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85`
  (`:404`) and `TRAFFICABILITY_MAX_WFPS = 0.75` (`:412`); `lat.md/scheduler.md:71`
  lists `ResumeConditions` without `lightning_clear` (corrected only at `:72`);
  `lat.md/tool-catalog.md` never lists `manage_work_windows`.
- **Fix:** correct the thresholds, list both window conditions, and add the
  tool to the observation group in the catalog.

#### L10. Provider schema bloat on `manage_work_windows`

- **Evidence (committed-artifact):** `docs/reference/tools/observe-8.json:759-901`
  declares ~40 properties (age_days, days_bred, deficiency_flags,
  payForSandbags, ...) beside `action`/`field_id`/`verb`. The mutation fallback
  keeps any key whose words appear in the description
  (`registry.ts:391-413`), and the description contains "day", "field",
  "spray", "smoke", "window" and "weather".
- **Impact:** the model sees unrelated arguments and no enumerated
  `enable`/`read` values.
- **Fix:** give the tool a hand-written closed schema with `action` enum
  `['enable','read']` and `fieldId`/`field_id`, or add the action list to the
  description and tighten the fallback.
