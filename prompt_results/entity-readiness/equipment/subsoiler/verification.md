# Verification: Subsoiler (`subsoiler`)

## What was verified

- Catalog row `subsoiler` in `src/farmbench/catalog/data/equipment.json`
  (900,000 / 472,500 / 20,250¢, lead 7, 150 hp, 3 m, 5 kph, T1, `till`) and
  `src/farmbench/catalog/equipment.ts`.
- Acquisition/lease/idempotency: `src/farmbench/tools/registry/machinery.ts`,
  `src/farmbench/engine/equipment-acquisition.ts`,
  `src/farmbench/engine/machinery-system.ts`.
- Compatibility/dispatch: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/scheduler/machine-capability.ts`,
  `src/farmbench/tools/registry/scheduler.ts`,
  `src/farmbench/tools/registry-work-orders.ts`,
  `src/farmbench/engine/tillage-policy.ts`.
- Deep-till settlement: `src/farmbench/engine/crop-operations.ts`
  (`applyFieldOperationCompletion` deep branch, `compactionAfterPass`),
  `src/farmbench/engine/state/foundation-seams.ts` (`MACHINE_PHYSICS_BOUNDS`,
  `TILL_SETTINGS_DEFAULTS`), `src/farmbench/engine/soil-grading.ts`,
  `src/farmbench/engine/crop-completion-harvest.ts`.
- Fuel/draft: `src/farmbench/engine/machinery-system.ts`
  (`deepTillFuelUpliftPct`), `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/fuel-pricing.ts`.
- Calibration/wear/repair/lay-up/resale/NAV: `src/farmbench/engine/calibration.ts`,
  `src/farmbench/engine/machinery.ts`,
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

seed `farmer-bench-audit-subsoiler`, ruleset `standard`, opening scenario
`default` (40-acre starting lease), horizon 365 days.
