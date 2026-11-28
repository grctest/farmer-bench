# Stage 3 — Lay-up action

Question: can the agent fog and store machines at a real cost?

## Design intent

`lat.md/machinery-labor.md` defines winter lay-up as a paid storage-prep action.

## What works (source-verified)

- `lay_up_machine` (`machinery-logistics.ts:1114-1293`) posts an 8,500-cent balanced `repairs`/`cash` entry, stamps `laidUp`, `layUpThroughYearIndex`, `sprayerLayUp` and a `MACHINE_LAID_UP` notice, and validates covered-shed capacity and funds.

## What is broken / missing for an AI agent

- **F-02:** `applyMachineLayUp` (`:1582`) is private and the tool duplicates its logic, creating two authorities.
- **F-03:** `fuelLitres` and live `daysUntilFreeze` are accepted but ignored.
- **F-05:** no busy-work-order guard, so an active machine can be laid up.

## How to fix

Unify both paths on one exported lay-up function; implement or drop the two schema arguments; mirror the Night busy-order check.
