# Findings and fixes — smoke/lightning work window

Severity: **H** = blocks an advertised capability, **M** = agent can be misled or a gate can be dodged, **L** = polish/docs. All 7 findings are `[source-verified]` against current source; no runtime probe was performed. **No previously reported finding was resolved** — all seven still reproduce.

## H1 — New outdoor/crew work orders are not work-window gated at creation

**Evidence** `[source-verified]`: `src/farmbench/tools/registry-work-orders.ts:415-424` sets `windowOperation = operation === 'spray' || operation === 'harvest' ? operation : undefined`; only those two get `workWindowGate(...)`. The `outdoor` verdict is consumed only by advisory reads at `tools/registry/info-advice.ts:108` and `tools/registry/scheduler.ts:1358,1426`. A newly created outdoor/crew order with `code: 'OK'` on a smoke-closed or lightning day therefore bypasses the gate even though the consolidated window says `outdoor: closed`.

**Impact:** the "one shared gate across all outdoor work" premise is false for crew work; smoke/lightning only bites spray and harvest creation plus paused-order resume.

**Fix:** in `registry-work-orders.ts#createWorkOrder`, map crew/outdoor operations to `workWindowGate(state, 'outdoor', field.trafficable || trafficOverride)` and return the canonical `{ code, enablingTool, restartDelayHours, day }` payload. Keep `trafficOverride` scoped to trafficability; do not let it override smoke/lightning.

## H2 — `restartDelayHours` has no scheduling consumer

**Evidence** `[source-verified]`: `work-windows.ts:24,75,191,199,207,216` computes and returns the delay (2 h on a lightning day); it is echoed to the agent at `registry-work-orders.ts:432`, `scheduler.ts:1366`, `carry-over.ts:552`, but a grep of `src/farmbench/**/*.ts` finds no timer/phase system that resumes a held order after the delay. `autoResumeDecision` (`carry-over.ts:502-589`) re-validates on each Night but has no `resumeAfter` stamp.

**Impact:** the advertised "restart in 2 hours" is advisory only; rescheduling is manual or waits for an unrelated Night pass.

**Fix:** add `resumeAfter` to the `ResumeDecisionContext`/held order in `engine/scheduler/carry-over.ts:474-493`, and consume it in the Morning/Night resume driver in `engine/labor-system.ts` (where `advanceWorkWindowNight` is already called). Keep manual resume as the fallback.

## M3 — Smoke hold converts to permanent cancellation when the agronomic window closes

**Evidence** `[source-verified]`: `carry-over.ts:527-534` returns `{ action:'cancel', code:'WEATHER_WINDOW_CLOSED' }` for `!context.windowOpen` *before* the smoke/lightning hold branch at `:535-553`. The cancel carries a `reason` and sunk cost but no `enablingTool` or replanning hint, so the agent cannot tell whether to retry next season.

**Impact:** a temporarily smoke-blocked order can be silently lost when its agronomic window expires.

**Fix:** reorder so the work-window hold is evaluated before the agronomic cancel when `context.workWindow.code` is `SMOKE_RESTRICTED`/`LIGHTNING_WINDOW`/`TRAFFICABILITY`; otherwise include `enablingTool: 'manage_work_windows'` and `reason: 'window expired; re-create after smoke clears'` in the cancel result.

## M4 — Global trafficability collapses per-field truth in the top-level observation

**Evidence** `[source-verified]`: `observe-views.ts:1465-1468` calls `assessWorkWindow(state, state.fields.some((f) => f.trafficable))`, so one trafficable field makes the farm-level spray/harvest/outdoor verdict ignore every frozen field. The per-field block at `observe-views.ts:1955` correctly uses `field.trafficable`.

**Impact:** the morning headline can read `open` while a specific field is closed by frost.

**Fix:** publish `workWindow` per field in `projectFieldBlocks` and change `projectWeatherView` to emit a map keyed by field id plus a `worstCase` aggregate, reusing `field.trafficable` for each entry.

## M5 — Smoke/harvest verdicts ignore trafficability inside `assessWorkWindow`

**Evidence** `[source-verified]`: `work-windows.ts:154-156` assigns the same `sprayAssessment` object to `harvest`; `sprayCode`/`outdoorCode` at `:136-147` include `TRAFFICABILITY` only in the outdoor branch. Harvest can therefore be reported `open` on frozen ground.

**Impact:** a harvest work order created from the window read can be admitted onto a non-trafficable field (the separate creation path does pass field trafficability at `registry-work-orders.ts:423`, so the read and the gate disagree).

**Fix:** construct a distinct `harvest` assessment whose code is `TRAFFICABILITY` with `enablingTool: 'install_tile'` when `!trafficable`, and add the same check to `spray`.

## L6 — The dedicated work-window tool drops alert detail

**Evidence** `[source-verified]`: `tools/registry/work-windows.ts:56` returns `alerts: workWindowAlerts(state).map((a) => a.id)`, discarding `message`, `severity` and `enablingTool` that `work-windows.ts:221-255` supplies. Full alerts are reachable only through `get_observation`.

**Impact:** the tool the prompt tells the agent to read each morning cannot explain *why* it is closed or how to respond.

**Fix:** return the alert objects (or `{ id, message, severity, enablingTool }`) in the `read` result.

## L7 — Documentation coverage and seedless human-play briefing

**Evidence** `[source-verified]`: `lat.md/tool-catalog.md#Observation and memory` contains no `manage_work_windows` entry, although `lat.md/weather.md#Work windows`:53 lists it; `runner/play.ts:67` calls `buildObservation(state)` without the session seed while `startPlayDay` holds one (`:59-61`). Smoke/lightning values are neutral (`0`/`false`) in a human-play briefing.

**Impact:** an agent following the tool catalog may never discover the window tool; human play cannot see the flags the CLI run uses.

**Fix:** add `manage_work_windows` to the tool catalog doc; thread the session seed into `buildObservation` in `runner/play.ts:67` (and `runner/delegation.ts` if it is also seedless).

## Previously reported, now resolved

**None.** All seven findings in the prior committed `findings-and-fixes.md` were re-checked and still reproduce at the current line numbers cited above. The "verified correct" items remain correct: the seam is default-enabled with the run seed (`engine/weather.ts:1081`), smoke/lightning draw from the isolated `weather.ops` stream (`work-windows.ts:61-69`), and Night caches day+1 including year rollover (`work-windows.ts:110-118`).

## Verified correct (not findings)

- All prompt-cited symbols exist at the stated names: `workWindowForDay`, `advanceWorkWindowNight`, `assessWorkWindow`, `workWindowAlerts`, `SMOKE_RESTRICT_INDEX` (55), `LIGHTNING_BASE_PROBABILITY` (0.06), `workWindowToolEntries`.
- `workWindowAlerts` emits high-severity, enabling-tool-bearing notices for smoke ≥ 55 and lightning (`work-windows.ts:237-254`).
- Paused orders are held (not silently resumed) on smoke/lightning codes (`carry-over.ts:535-553`).
- No live model provider was invoked; no runtime probe was claimed.
