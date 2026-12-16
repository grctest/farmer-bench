# Stage 7 - Action

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Alerts normally carry `enablingTool`, normalized through
  `noticeEnablingTool`/`resolveEnablingTool` and validated against registered names
  (`src/farmbench/engine/observe-alerts.ts`;
  `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`).
- Acting is a real tool call: for example a zone stress alert names a spray/scout
  tool, an imagery alert names `order_imagery` (imagery.ts:364-380), a heed
  withdrawal alert names the treatment/herd tools, and a power alert names
  `report_grid_outage`/`get_power_status`.
- After action, the alert's source state changes, so the next observation no
  longer emits it (alerts are pure readers).

## What is broken or missing

- Some alerts omit an enabling tool when the mapping is unknown; the row then has no action.
- A "critical" alert that is actually a warning (downgraded) may name a tool that resolves only the warning, not the severity.

## Fix

- Require every alert with a non-info severity to carry an enabling tool or an explicit `noActionAvailable` reason; add the missing mappings.
