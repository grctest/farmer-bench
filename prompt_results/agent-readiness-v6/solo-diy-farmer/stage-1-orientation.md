# Stage 1 — Orientation

**Question:** Does the solo owner see hours, fatigue, blocked capabilities, payable wall, queue state, resume conditions and next enabling tools without a crew view?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `get_observation` registered, phase `*` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` | source-verified | Pass |
| `get_action_capacity` registered | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` | source-verified | Pass |
| `get_owner_status` registered | `observeToolEntries` (`name: 'get_owner_status'`) | source-verified | Pass |
| `get_work_orders` registered | `observeToolEntries` | source-verified | Pass |
| `get_profit_levers` registered | `tools/registry/profit-levers.ts#profitLeversToolEntries` | source-verified | Pass |
| Owner wellbeing and blocked capabilities are published | `engine/observe.ts#buildObservation` publishes owner work capability when injury active; `engine/owner-exposure.ts#ownerStatusPayload` | source-verified | Pass |
| Payable wall / 14-day cash runway published | `lat.md/tools.md#Observations` | source-verified | Pass |

## Trace

- **Public tools:** the five named reads plus `get_observation({mode:'delta'})` and `get_notices`.
- **Schema:** read-only; `get_observation` supports cursor/limit and `mode`.
- **Handler:** engine observation builders; no mutation.
- **Observation:** owner fatigue/hours, `blockedCapabilities`, work orders with `resumeConditions`, payable wall, opportunities with `tool`/`requires`.
- **Settlement:** none.

## What works

A solo agent has a complete read surface for its own constraints. `buildObservation` includes owner capability when an injury is active, so a blocked tool is discoverable rather than a silent rejection. The payable wall and queue state are available without hiring a foreman.

## What is broken or missing

The owner capability map is separately owned by `owner-exposure.ts` (`OWNER_CAPABILITY_TOOLS` at line 137), and the dispatcher consumes it through an owner-injury guard (`tools.md#Dispatcher sessions`). If a tool name drifts from that map, a hazardous call can be blocked or wrongly allowed without a test signal. `crewHint` points at `hire_worker`, which is deliberately out of scope for this persona and can mislead an agent that treats it as a prerequisite.

## Fix

Add a `blockedReason`/`enablingTool` to each `blockedCapabilities` entry and label `crewHint` as `optionalAdvice: true` in observation so a no-hire agent can ignore it safely.

## Regression scenarios

- **Positive:** an injured owner observation names the blocked tool and `rest_until_fit` as the enabling tool.
- **Negative:** a non-injured owner sees no blocked capabilities and a `crewHint` labelled optional.
