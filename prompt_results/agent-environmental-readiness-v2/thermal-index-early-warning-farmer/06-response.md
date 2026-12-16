# Stage 6 - Response

## What works (source-verified)

- Heat: shelter mitigation (`mitigateThermalLoad`), ventilation automation, ration/water adjustments and breeding timing all mutate state through tools.
- Cold: shelter relief, winter rations, bedding and retreating stock indoors are real actions.
- Response actions are dispatched as normal work orders/chores, so their effects land in the Night tick.

## Gaps for an agent

- No warning-driven one-call response exists (e.g. "deploy cooling" as a per-day action with a cost and measured relief); the agent must compose housing, ration and water actions itself (Medium).
- The thermal index itself is not an input to any tool's decision - e.g. the ration tool does not read THI to suggest a heat ration.

## Verdict

**Reachable**: the mitigations exist, but they are not keyed to the warning.

## Fix

Add a `respond_to_thermal_stress` action (or extend `manage_livestock`) that reads the current flag and applies the species-appropriate bounded mitigation with its cost.
