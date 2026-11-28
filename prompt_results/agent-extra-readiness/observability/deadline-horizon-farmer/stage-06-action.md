# Stage 6 — Action

**Lens audit stage** of the deadline-horizon-farmer operational loop. Verdict: PASS — enabling actions exist and are named..

## What works
- Named deadline entries publish validated enabling tools; the agent can call `pay_payroll`, `file_report`, `file_labour_compliance`, `enroll_non_crop_policy`, `get_upcoming_obligations`, etc. before the due day.
- These are real registered tools in `tools/registry.ts#TOOL_REGISTRY`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/observe-alerts.ts#namedDeadlines` (426–437) and `tools/registry.ts#TOOL_REGISTRY`.
- runtime-probed: every sampled deadline in the seed 1 season carried an `enablingTool`.

## Stage verdict
PASS — enabling actions exist and are named.
