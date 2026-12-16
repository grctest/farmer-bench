# Stage 1 - Tool exposure

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `order_imagery`, `apply_imagery_prescription` and `get_imagery_status` are registered by `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` (`lat.md/crops.md#Precision imagery and decision support`), dispatcher-routed with phase gates.
- `buy_sensor` and the information reads are registered in
  `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`.
- The observation surfaces imagery alerts and sensor/info slices, so the agent can read before acting.

## What is broken or missing

- The imagery tools are grouped under the field domain; nothing in the tool list says by name that a stale reading must be refreshed with `order_imagery` before a prescription.
- Status and order are separate tools, so the agent must infer the workflow.

## Fix

- Add an `enablingTool`/workflow line to the imagery tool descriptions and to the alert (`order_imagery` then `apply_imagery_prescription`).
