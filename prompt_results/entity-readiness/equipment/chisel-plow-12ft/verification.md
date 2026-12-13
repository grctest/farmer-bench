# Verification: Chisel plow (12 ft) (`chisel_plow_12ft`)

## What was verified

- Catalog row `chisel_plow_12ft` in `src/farmbench/catalog/data/equipment.json`
  (1,400,000 / 735,000 / 31,500¢, lead 0, 150 hp, 3.7 m, T1, `till`), the
  starting-fleet unit (condition 60, 600,000¢) and
  `src/farmbench/catalog/equipment.ts`.
- Acquisition/duplicate rules: `src/farmbench/tools/registry/machinery.ts`,
  `src/farmbench/engine/equipment-acquisition.ts`.
- Compatibility/dispatch: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/scheduler/machine-capability.ts`,
  `src/farmbench/tools/registry/scheduler.ts`,
  `src/farmbench/tools/registry-work-orders.ts`,
  `src/farmbench/engine/tillage-policy.ts`.
- Till settlement: `src/farmbench/engine/crop-operations.ts`
  (`applyFieldOperationCompletion`, `tillPassQuality`, `compactionAfterPass`).
- Calibration: `src/farmbench/engine/calibration.ts`,
  `src/farmbench/engine/machinery-system.ts`,
  `src/farmbench/tools/registry/machinery-logistics.ts`.
- Wear/repair/lay-up/resale/NAV: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/machinery-system.ts`,
  `src/farmbench/tools/registry/machinery-repair.ts`,
  `src/farmbench/tools/registry/machinery-auction.ts`,
  `src/farmbench/engine/scoring.ts`.
- Design intent: `lat.md/machinery-labor.md`, `catalog-loaders.md`,
  `catalog-domains.md`, `crops.md`, `crop-operations.md`, `land-water.md`,
  `scheduler.md`, `season-workflows.md`, `tool-plumbing.md`, plus
  `README.md`/`CHANGELOG.md` as directed.

## What was not run

- No `bun test`, full check chain, dispatcher probe or live model provider.
- No fixed-seed 365-day run. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` file was modified.

## Environment

- Workspace `/workspace/farmer-bench` read cleanly; no EIO on any audited path.

## Declared replay identity (for a later probe)

seed `farmer-bench-audit-chisel-plow-12ft`, ruleset `standard`, opening scenario
`default` (40-acre starting lease), horizon 365 days.
