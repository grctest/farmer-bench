# Stage 3 — Lay-up action

Question: can the agent fog/store machines at a real cost, and is the action reachable?

## Design intent

`lat.md/machinery-labor.md#Acquisition and auctions` names `MACHINE_LAY_UP_COST_CENTS` and the lay-up notice; `lat.md/tool-domains.md#Schema fallbacks` requires native callers to express handler arguments.

## What works (source-verified)

- `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (`:1114-1120`) registers `lay_up_machine`, domain `machinery`, order 72.8, phase `M/A/E`, with a hand-written schema exposing `machineId`, `machine_id`, `structureId`, `structure_id`, `daysUntilFreeze`, `fuelLitres`, `dry_run` (`:1123-1135`); the fallback JSON also lists machine id keys.
- Guards: unknown machine `UNKNOWN_MACHINE` (`:1142-1147`), `ALREADY_LAID_UP` for same-year repeats (`:1149-1158`), `NO_COVERED_STORAGE` / `SHED_FAILED` / `SHED_FULL` via `coveredShedForLayUp` (`:1164-1193`), `UNKNOWN_IMPLEMENT` via catalog (`:1195-1207`), `INSUFFICIENT_FUNDS` (`:1208-1214`).
- **Real cost:** `postLedgerEntry` debits `repairs` 8,500 and credits `cash` 8,500 (`MACHINE_LAY_UP_COST_CENTS`, `machinery-system.ts:1455`; tool `:1228-1244`). State stamps `laidUp`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `layUpDay` (`:1245-1266`) and sprayers get a `sprayerLayUp` drained/segregated record (`:1257-1265`).
- `MACHINE_LAY_UP_NOTICE` (`machinery-system.ts:1458`) is emitted with the cost in the message (`machinery-logistics.ts:1275-1288`).

## What is broken / missing for an AI agent

- `daysUntilFreeze` and `fuelLitres` are accepted but never read by the handler (grep of the handler shows only `machineId`, `structureId`, `dry_run`); an agent cannot pass a planned lay-up date or a fuel amount.
- `applyMachineLayUp` (`machinery-system.ts:1541`) is module-private; the public action is a second implementation of the same cost/stamp/notice inside the tool, so the cited symbol is not directly reachable or callable from the tool surface.

## How to fix

- Either remove the unused args or implement them (derive `daysUntilFreeze` from `daysUntilFreezingSeason`, use `fuelLitres` with `refuelTank`).
- Export `applyMachineLayUp` and have the tool call it so one authority owns the cost/stamp.
