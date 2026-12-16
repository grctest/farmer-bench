# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Harvest binds machine_operator, not flower_cutter | `SPECIALTY_FOR_OPERATION.harvest = 'machine_operator'` (`src/farmbench/engine/scheduler/index.ts:255`); no flower_cutter entry in the map (`:248-268`) | source-verified |
| Posting checks no cutter specialty/skill/availability | `postFlowerCutLabour` checks employment, PPE and the daily cap only (`src/farmbench/engine/labor.ts:269-310`) | source-verified |
| Result | the cutter qualification is unreachable for the live harvest path | source-verified |

## Trace

- Tool: flower harvest
- Handler: crop harvest completion
- Symbols: `SPECIALTY_FOR_OPERATION`, `postFlowerCutLabour`
- Class: source-verified

## Assessment

Fail - see FLC-A1.
