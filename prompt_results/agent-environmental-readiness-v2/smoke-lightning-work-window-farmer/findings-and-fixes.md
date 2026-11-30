# Findings and fixes — smoke / lightning work-window farmer (renewed analysis, 2026-11-30 current-source trace)

Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: consolidated smoke/lightning work window only.

## Current findings

### F1 — High [S] Outdoor/crew work orders bypass the window gate
`createWorkOrder` (`tools/registry-work-orders.ts:449-457`) maps only `spray`/`harvest` to `workWindowGate`; `workWindowGateForOrder` (`engine/work-windows.ts:238`) has no production caller, and `outdoor` is consumed only by advisory reads (`info-advice.ts:109`, `scheduler.ts:1358,1426`). A crew order is created `OK` on a smoke-closed day. **Fix:** map crew/outdoor operations to `workWindowGateForOrder(state, order, ...)` at creation, keeping `trafficOverride` scoped to trafficability. **Positive regression:** a crew order on a smoke-closed day returns `SMOKE_RESTRICTED` with an enabling tool. **Negative regression:** a clear day creates the same crew order with `OK`.

### F2 — High [S] `restartDelayHours` has no scheduling consumer
The 2 h lightning restart delay is computed (`work-windows.ts:77,225`) and echoed (`registry-work-orders.ts:466`, `scheduler.ts:1366`, `carry-over.ts:552`), but no `resumeAfter` symbol exists and no timer/phase driver resumes a held order. **Fix:** add `resumeAfter` to `ResumeDecisionContext`/held order (`carry-over.ts:463-491`) and consume it in the `labor-system.ts` resume driver. **Positive regression:** a lightning-held order resumes automatically after the published delay when the gate clears. **Negative regression:** an order held for an agronomic reason without a window delay resumes only via existing logic.

### F3 — Medium [S] Smoke hold can be lost to an earlier agronomic cancel
`carry-over.ts:527-534` cancels on `!context.windowOpen` before the smoke/lightning/trafficability hold at `:535-553`, and the cancel lacks a replanning hint. **Fix:** evaluate the work-window hold before the agronomic cancel for those codes, or include `enablingTool: 'manage_work_windows'` and a retry hint in the cancel. **Positive regression:** a smoke-held order returns a hold code with a retry hint. **Negative regression:** a genuinely expired agronomic order still cancels.

### F4 — Medium [S] Top-level observation collapses per-field trafficability
`observe-views.ts:1196` uses `state.fields.some(f => f.trafficable)`, so one trafficable field masks frozen fields in the farm-level verdict; the per-field block (`:1686`) uses `field.trafficable` correctly. **Fix:** emit a per-field window map keyed by field id plus a `worstCase` aggregate in `projectWeatherView`. **Positive regression:** a farm with one trafficable and one frozen field reports both verdicts and a worst case. **Negative regression:** a uniformly trafficable farm reports one consistent verdict.

### F5 — Low [S] Work-window tool drops alert detail and docs/play are incomplete
`tools/registry/work-windows.ts:56` returns only `alert.id`, discarding message/severity/enablingTool; `manage_work_windows` is absent from `lat.md/tool-catalog.md`; `runner/play.ts:67` calls `buildObservation(state)` without the session seed, so human-play briefings show neutral smoke/lightning. **Fix:** return structured alerts, document the tool, and thread the seed into `buildObservation`. **Positive regression:** the tool returns message/severity and a seeded briefing shows non-neutral smoke. **Negative regression:** an unseeded call still returns a neutral, non-crashing read.

## Resolved since the prior audit

- **Former M5 — smoke/harvest verdicts ignored trafficability:** RESOLVED. `assessWorkWindow` (`work-windows.ts:156-182`) builds a distinct `harvest` assessment with a `TRAFFICABILITY` code and `enablingTool: 'install_tile'`; `lat.md/weather.md:55` documents separate harvest assessment. [S]
- **Verified-correct set holds:** default-enabled seeded smoke/lightning seam, isolated `weather.ops` draws, and correct day+1 night caching including year rollover (`work-windows.ts:106-121`). [S]

## Verified working (not findings)

`workWindowForDay` (`work-windows.ts:52-79`) is a real seeded verdict; `SMOKE_RESTRICT_INDEX = 55` and `LIGHTNING_BASE_PROBABILITY = 0.06` are live; `workWindowAlerts` publishes high-severity notices; spray/harvest order creation and `fieldWorkToolEntries` are gated; `autoResumeDecision` holds paused orders with an enabling tool. No runtime probe or artifact regeneration.
