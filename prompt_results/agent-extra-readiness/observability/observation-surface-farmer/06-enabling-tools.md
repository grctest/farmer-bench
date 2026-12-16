# Stage 6 - Enabling tools

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Every alert/notice/opportunity hint is normalized through
  `noticeEnablingTool` -> `resolveEnablingTool` and validated against registered
  tool names (`src/farmbench/engine/observe-alerts.ts`;
  `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`),
  with legacy aliases (`get_apiary_status` -> `get_apiary_quality`) mapped
  (`src/farmbench/engine/enabling-tool-aliases.ts`).
- Opportunities carry `enablingTool` fallback to their tool
  (observe.ts:4337-4351).
- Notices carry `enablingTool` when the notice maps to a tool
  (observe-views.ts:5163-5176).

## What is broken or missing

- Readiness rows name only `husbandry_task` (observe-views.ts:4555, 4801) even when the chore is `inspect` (which also accepts a vet call) or a reserve refill (which may need `buy_input`/`water`).
- Some named deadlines have no enabling tool (`insurance:rma:premium_due`, policy `premium_due`, certification expiry - observe-alerts.ts:700-758), so the agent sees a date with no action.
- A notice whose enabling tool cannot be resolved is published without one, with no "no action available" marker.

## Fix

- Map each readiness reason to its concrete tool(s), and for deadlines without a tool emit an explicit `enablingTool: null` plus a reason instead of silently omitting the field. See the deadline-horizon audit for the named cases.
