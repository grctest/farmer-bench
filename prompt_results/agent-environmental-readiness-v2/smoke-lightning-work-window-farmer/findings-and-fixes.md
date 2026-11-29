# Findings and fixes — smoke / lightning work window

Severity: **H** = advertised capability blocked, **M** = agent misled or gate dodgeable, **L** = polish/docs. Labels: **[source-verified]**, **[runtime-probed]**, **[committed-artifact]**. Every stale finding was re-checked against current source; resolved items are listed at the end.

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| H1 | High | New outdoor/crew work orders bypass the window gate | OPEN | 3,7 |
| H2 | High | `restartDelayHours` has no scheduling consumer | OPEN | 4,6 |
| M3 | Medium | Smoke hold converts to permanent cancel when agronomic window closes | OPEN | 4 |
| M4 | Medium | Global trafficability collapses per-field truth in top-level observation | OPEN | 6 |
| L6 | Low | Work-window tool drops alert detail | OPEN | 1 |
| L7 | Low | Catalog omission + seedless human-play briefing | OPEN | 1 |

## H1 — New outdoor/crew work orders are not gated (OPEN)

- **Evidence [source-verified]:** `tools/registry-work-orders.ts:415` maps only `spray`/`harvest` to `workWindowGate`; `outdoor` is consumed only by advisory reads (`info-advice.ts:109`, `scheduler.ts:1358,1426`).
- **Fix:** in `createWorkOrder`, map crew/outdoor operations to `workWindowGate(state, 'outdoor', field.trafficable || trafficOverride)` and keep `trafficOverride` trafficability-scoped.

## H2 — `restartDelayHours` has no consumer (OPEN)

- **Evidence [source-verified]:** computed at `work-windows.ts:77,225`, echoed at `registry-work-orders.ts:432`, `scheduler.ts:1366`, `carry-over.ts:552`; no `resumeAfter` symbol in `src/**` and no timer/phase driver consumes the delay.
- **Fix:** add `resumeAfter` to `ResumeDecisionContext`/held order (`carry-over.ts:463-491`) and consume it in the resume driver in `labor-system.ts`.

## M3 — Hold lost to agronomic cancel (OPEN)

- **Evidence [source-verified]:** `carry-over.ts:527-534` cancels on `!context.windowOpen` before the smoke/lightning/trafficability hold at `:535-553`; the cancel lacks `enablingTool`/replanning hint.
- **Fix:** evaluate the work-window hold before the agronomic cancel for those codes, or include `enablingTool: 'manage_work_windows'` and a retry hint in the cancel.

## M4 — Global trafficability aggregate (OPEN)

- **Evidence [source-verified]:** `observe-views.ts:1196` uses `state.fields.some(f => f.trafficable)`; the per-field block at `:1686` uses `field.trafficable`.
- **Fix:** emit a per-field window map plus `worstCase` in `projectWeatherView`.

## L6 — Alert detail dropped (OPEN)

- **Evidence [source-verified]:** `tools/registry/work-windows.ts:56` returns only `alert.id`; `work-windows.ts:247-282` supplies message/severity/enablingTool.
- **Fix:** return structured alerts.

## L7 — Catalog + seedless play (OPEN)

- **Evidence [source-verified]:** no `manage_work_windows` in `lat.md/tool-catalog.md` (but in `lat.md/weather.md:53`); `runner/play.ts:67` calls `buildObservation(state)` without the seed from `startPlayDay` (`:59-61`).
- **Fix:** document the tool in the catalog; thread the seed into `buildObservation`.

## Now resolved (verified in current source)

- **M5 (stale: "smoke/harvest verdicts ignore trafficability") — RESOLVED.** `assessWorkWindow` now builds a distinct `harvest` assessment with `harvestCode` including `TRAFFICABILITY` and `enablingTool: 'install_tile'` (`work-windows.ts:156-182`); `lat.md/weather.md:55` documents that harvest is assessed separately and all three verdicts respect trafficability. No longer counted as an open finding.
- Verified-correct set still holds: default-enabled seeded seam, isolated `weather.ops` draws, and day+1 night caching including year rollover.

## Fix order

1. H1 + H2, 2. M3 + M4, 3. L6 + L7.
