# Stage 7 - Action

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- A wake returns the run and the alert ids (phase-advance.ts:296-304), and the agent is back in its interactive phase where the alert's enabling tool is callable (zone alerts carry `enablingTool` through `zoneAlertGuidance`, and the observation normalizes it).
- Resolving the underlying condition changes zone/pen state (for example treating a diseased pen, harvesting a pond), so the alert filter stops emitting it on the next read.
- The withdrawal alert resolves through treatment completion/expiry, tracked by `withdrawalTicksRemaining`.

## What is broken or missing

- The wake record carries only ids; the agent must re-read the observation to learn the cause and tool.
- If the condition cannot be resolved (chronic withdrawal), the agent can be woken every day with no new information.

## Fix

- Attach `{id, type, message, enablingTool}` to the wake record, and let the agent acknowledge a persistent alert to suppress it for the sleep.
