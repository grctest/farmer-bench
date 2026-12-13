# Verification: Roller (`roller`)

## What was verified

- Catalog row `roller` in `src/farmbench/catalog/data/equipment.json`
  (700,000 / 367,500 / 15,750¢, lead 0, 75 hp, 6.1 m, T1, `roll`) and
  `src/farmbench/catalog/equipment.ts`.
- Acquisition/duplicate/lease and the catalog projection:
  `src/farmbench/tools/registry/machinery.ts`,
  `src/farmbench/engine/equipment-acquisition.ts`,
  `src/farmbench/engine/machinery-system.ts`.
- Compatibility/dispatch: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/scheduler/machine-capability.ts`,
  `src/farmbench/tools/registry-work-order-activation.ts`,
  `src/farmbench/tools/registry/scheduler.ts`.
- Calibration seam: `src/farmbench/tools/registry/machinery-logistics.ts`,
  `src/farmbench/engine/calibration.ts`.
- Roll settlement: `src/farmbench/engine/crop-operations.ts:2156-2300`
  (`applyFieldOperationCompletion` roll branch, crust accumulator),
  `src/farmbench/engine/crop-completion.ts:983-996`,
  `src/farmbench/engine/timing-curves.ts`, `src/farmbench/engine/yield.ts`.
- Wear/repair/lay-up/resale/NAV: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/machinery-system.ts`,
  `src/farmbench/tools/registry/machinery-repair.ts`,
  `src/farmbench/tools/registry/machinery-auction.ts`,
  `src/farmbench/engine/scoring.ts`.
- Design intent: `lat.md/machinery-labor.md`, `scheduler.md`, `crops.md`,
  `crop-operations.md`, `land-water.md`, `tool-plumbing.md`, plus
  `README.md`/`CHANGELOG.md` as directed.

## What was not run

- No `bun test`, full check chain, dispatcher probe or live model provider.
- No fixed-seed 365-day run. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` file was modified.

## Environment

- Two transient filesystem `NotFound` write failures in the target folder were
  retried after a wait and succeeded. No EIO; no path was skipped.

## Declared replay identity (for a later probe)

seed `farmer-bench-audit-roller`, ruleset `standard`, opening scenario
`default` (40-acre starting lease), horizon 365 days.
