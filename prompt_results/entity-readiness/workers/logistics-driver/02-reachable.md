# Stage 2 - Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Skill floor for haul | `HAUL_MIN_SKILL = 0.5` (`src/farmbench/engine/scheduler/index.ts:200`) | source-verified |
| CDL or exemption gate | `cdlGateForHaul` with `FARM_CDL_EXEMPT_MILES = 150` (`src/farmbench/engine/task-assignments.ts:210`, `:312`; `scheduler/index.ts:374-385`) | source-verified |
| Truck payload | `TRUCK_PAYLOAD_SHORT_TONS` and catalog `payload_tons` in `haulLoadGate` (`src/farmbench/engine/crop-haul.ts:400-415`) | source-verified |

## Trace

- Tool: `create_work_order` (haul), `haul_load`
- Handler: scheduler qualification + `haulLoadGate`
- Mutation: haul order, inventory move
- Symbols: `operatorQualifiedForOperation`, `cdlGateForHaul`, `haulLoadGate`
- Class: source-verified

## Assessment

Pass: distance, skill and CDL gates are engine-side.
