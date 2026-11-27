# Stage 2 — Power availability

`powerAvailable` is a genuine predicate with several live callers, but it is vacuous in a default run (returns true when no power seam exists) and it does not gate the persona's main power-consuming action — manual irrigation. This is essentially v1's finding, still open.

## What works

- `powerAvailable(state)` (`src/farmbench/engine/power-system.ts:95-103`) returns `true` when the seam is absent or grid is up; with the grid down it requires a usable automatic-transfer generator whose kW rating covers installed automation load (`generatorUsable` `:53-69`, `installedAutomationLoadKw` `:84-92`). [[lat.md/land-water#Farm utilities]]
- Live callers gate automation execution (`src/farmbench/engine/automation.ts:194,289,332`), security cameras, herd work and digester construction (`src/farmbench/engine/diversified-enterprises.ts:853-863`, with `enablingTool: 'buy_automation'`/`'refuel_generator'`).
- `get_power_status` exposes the result to the agent (`src/farmbench/tools/registry/operations.ts:742`), and `report_grid_outage` returns `powerAvailable` after the mutation (`:721`).

## What is broken or missing for an AI agent

- **F-03:** the canonical opening has no `extendedSystems.power`, so the gate always passes; an agent cannot observe a "power available" boolean as true with a reason.
- `applyIrrigateCompletion` (`src/farmbench/engine/water-rights.ts:899-1031`) contains no power check; a manual `irrigate_field` work order pumps and debits electricity cash with the grid down. A grep of `water-rights.ts` finds no `powerAvailable`.
- Work-order creation for irrigation (`src/farmbench/tools/registry/field-work.ts:145`) advertises water-right/well-capacity checks but not power.

## How to fix

1. Add a `powerAvailable` check in irrigation work-order creation/completion that returns a domain rejection naming `get_power_status`/`refuel_generator`.
2. Seed or advertise a default power seam (preserving standard-ruleset hash compatibility) so the gate is meaningful from day 1.
3. Publish `powerAvailable` and a reason in `Observation.infrastructure`.

## Evidence

`src/farmbench/engine/power-system.ts:53-103`; `src/farmbench/engine/automation.ts:194,289,332`; `src/farmbench/engine/diversified-enterprises.ts:853-863`; `src/farmbench/engine/water-rights.ts:899-1031`; `src/farmbench/tools/registry/field-work.ts:145`; `src/farmbench/tools/registry/operations.ts:731-745`. [[lat.md/land-water#Farm utilities]] Probe unavailable (EIO), see F-10.
