# Stage 6 — Enabling-tool loss

**Status: PARTIAL.** A dropped notice may be the one carrying an enabling tool.
*Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/observe.ts#NoticeObservation:1265-1277` has no `severity` field;
`observe-views.ts:3037` keeps the last 100 actionable notices after an id-sort, so there
is no way to prioritize which survive. Seed-1 probe with 150 `MACHINE_BREAKDOWN` notices
(all carrying `repair_machine`) dropped 50 — all of them actionable. *source-verified +
runtime-probed.*

A separate gap: `MACHINE_GROUNDED` is emitted at `machinery-system.ts:510` with text naming
`repair_machine`, but is absent from `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2214-2315`,
which maps `MACHINE_BREAKDOWN` at 2230), so `noticeEnablingTool:2318-2324` returns
undefined for it. *source-verified.*

Fix: add a bounded `severity` to notice emitters and `NoticeObservation`, sort actionable
notices by severity then `byId` before the last-N slice, and add
`MACHINE_GROUNDED: 'repair_machine'`. Keep `noticeCount`/`noticesDropped` unchanged.
