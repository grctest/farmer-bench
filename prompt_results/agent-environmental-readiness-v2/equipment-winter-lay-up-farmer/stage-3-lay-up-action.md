# Stage 3 — Lay-up action (`applyMachineLayUp`, `MACHINE_LAY_UP_COST_CENTS`, `MACHINE_LAY_UP_NOTICE`)

The agent must be able to fog and store machines at a real cost.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Tool | `lay_up_machine` (`M/A/E`) | `src/farmbench/tools/registry/machinery-logistics.ts:1391-1616` |
| Cost constant | `MACHINE_LAY_UP_COST_CENTS = 8_500` | `src/farmbench/engine/machinery-system.ts:2318` |
| Notice constant | `MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` | `src/farmbench/engine/machinery-system.ts:2321` |
| Cash guard | Yes, tool path | `src/farmbench/tools/registry/machinery-logistics.ts:1485-1491` |
| Shed requirement | Yes, covered intact shed with floor space | `:1441-1471`; `:1358-1388` |
| Ledger | Balanced repairs/cash 8,500c | `:1513-1529` |
| State write | `laidUp`, `layUpStructureId`, year stamps, sprayer drain | `:1530-1551` |
| Notice | `MACHINE_LAID_UP` | `:1570-1572` |
| Night equivalent | Automatic pass posts the same cost | `src/farmbench/engine/machinery-system.ts:2404-2527` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** hand-written closed schema with `machineId`, `structureId`, `daysUntilFreeze`, `fuelLitres`,
  `dry_run` (`:1400-1412`).
- **Registration/availability:** registered through `machineryToolEntries` (`registry/machinery.ts:2004-2005`).
- **Handler:** validates machine, shed, catalog implement, cash and busy state, then posts and stamps.
- **Engine mutation:** machine lay-up stamps and optional sprayer winterising record.
- **Scheduler/Night caller:** the Night pass performs the same storage automatically.
- **Persisted state/invariants:** `layUpThroughYearIndex` extends cover into the following spring.
- **Observation/alert:** `MACHINE_LAID_UP` and `SPRAYER_BOOM_DRAINED`.
- **Ledger/NAV:** 8,500c debit to repairs, cash credit.
- **Source symbol file:line:** `src/farmbench/tools/registry/machinery-logistics.ts:1391-1616`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** The action is exposed, reachable, mutates state and settles cash, with a dry-run preview and a
meaningful shed precondition.
