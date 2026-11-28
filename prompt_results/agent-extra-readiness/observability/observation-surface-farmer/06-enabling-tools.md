# Stage 6 — Enabling tools

**Status: PARTIAL.** Most actionable slices name a tool; three do not.
*Evidence: source-verified + runtime-probed.*

`buildObservation` validates opportunity tools via `validateRegisteredToolReference`
(`observe.ts:2523-2537`) and sets `enablingTool` on `tmrMixing` (2412) and info views
(2513); notice enabling tools come from `noticeEnablingTool`
(`observe-alerts.ts:2318-2324`). Gaps: `pendingInputs` (stage 4), readiness items (stage 3),
and `MACHINE_GROUNDED` notices — emitted at `machinery-system.ts:510` but absent from
`NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2214-2315`), unlike `MACHINE_BREAKDOWN →
repair_machine` (2230). *source-verified.*

Fix: add the three enabling-tool mappings; a seed-1 probe can then assert every
actionable slice carries a registered tool.
