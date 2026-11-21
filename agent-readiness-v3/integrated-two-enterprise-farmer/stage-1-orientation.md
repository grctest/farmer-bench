# Stage 1 — Orientation

**Intended behavior.** Before acting, an agent playing two enterprises must be able to see both domains in the public observation surface: field/soil truth for the crop side, herd and apiary status for the partner side, the public profit levers, observation alerts, and the real scheduler capacity. Design intent lives in `lat.md/tools.md#Observations` (a compact view of fields, herds, work orders, alerts, opportunities and deadlines), `lat.md/tool-catalog.md#Observation and memory`, `lat.md/state-model.md#Active domains` (domains resolve from state presence), and `lat.md/scheduler.md#Crew capacity caveat` (`get_action_capacity` reports the same state-derived slots).

**What works now.** All orientation tools are exposed, reachable and return live state. A seed-1 probe (`createRun({ seed: '1' }) → createSession → invokeTool`) returned:

- `get_field_status` → `F-001`, 40 acres, `trafficable: true`, soil water 140 mm, no crop; `get_herd_status` → opening `H-001:layer:60` with care quality fields; `get_apiary_quality` → `colonies: []` before establishing bees.
- `get_profit_levers` → a public, labelled lever list (`crop` → `plant_field`, `bees` → `manage_bees`, etc.). `lat.md/tool-catalog.md#Info, compliance, and systems` documents `get_profit_levers`.
- `get_action_capacity` → `{ crew:1, machines:10, schedulableMachines:10, queued:0, paused:0 }`, confirming `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts:55`) feeds both the scheduler and the agent view. IE-4a FIXED.
- `get_observation` → `domains: ["farm","livestock","apiary","bees","machinery","storage"]` and a `capacity` block (`machineSlots:10, crewSlots:1`). Both blocks were absent in v1/v2; they now come from `activeDomains` / `domainCapabilityMap` (`src/farmbench/engine/active-domains.ts:11,49`) and the capacity model, wired at `src/farmbench/engine/observe.ts:450,452,1150,1777`. IE-12 FIXED.
- Work-order observations now carry `priority`, `dueDay`, `machineId`, `operatorId`, `acres` (`src/farmbench/engine/observe.ts:269-281,834-845`), and queued orders emit an alert naming `get_action_capacity` (`src/farmbench/engine/observe.ts:887`).

**What is broken or missing now.**

- The canonical opening is not a clean two-enterprise start: it always seeds a 60-head layer herd `H-001` (`src/farmbench/engine/scenario.ts:113-126`) and an empty apiary. An agent restricted to *exactly two* enterprises must either keep the layers (making three) or find no divest tool. No two-enterprise opening exists in `src/farmbench/engine/state/opening-scenarios.ts` (only `standard` and three seed-varied variants). IE-13 STILL-OPEN.
- `Observation` does not expose a per-domain profit/NAV breakdown for the two enterprises; `get_profit_levers` is a static label list, not a state-ranked projection. This is a legibility gap, not a broken mutation.
- Reflection is a hard gate: after a day closes without reflection the dispatcher rejects mutations with `PHASE_NOT_ALLOWED` until `end_day` is called (probe: phase `reflection` blocked `manage_bees`). Documented behavior (`lat.md/agent-memory.md#Scratchpad lifecycle`), but a two-enterprise driver must resolve it every day.

**Exact fixes.**

1. Add a `two_enterprise` opening to `src/farmbench/engine/state/opening-scenarios.ts` that builds from a scenario with one crop field plus one chosen partner herd (or no herd) and no pre-seeded layers, and expose it through `buildOpeningState` / run config. Alternatively add a `retire_enterprise` tool that removes `H-001` cleanly (ledger/NAV release) (IE-13).
2. Keep the `domains` and `capacity` observation blocks; optionally add a per-domain NAV line so the agent can compare the two enterprises' contribution (low priority).
