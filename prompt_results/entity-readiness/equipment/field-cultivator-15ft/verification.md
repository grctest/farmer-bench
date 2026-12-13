# Verification: Field cultivator (15 ft) (`field_cultivator_15ft`)

## What was verified

- Catalog row `field_cultivator_15ft` in
  `src/farmbench/catalog/data/equipment.json` (1,200,000 / 630,000 / 27,000¢,
  lead 0, 150 hp, 4.6 m, T1, `till`), the starting-fleet unit (condition 60,
  600,000¢) and `src/farmbench/catalog/equipment.ts`.
- Acquisition/duplicate rules and catalog projection:
  `src/farmbench/tools/registry/machinery.ts`,
  `src/farmbench/engine/equipment-acquisition.ts`.
- Compatibility/dispatch: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/scheduler/machine-capability.ts`,
  `src/farmbench/tools/registry/scheduler.ts`,
  `src/farmbench/tools/registry-work-orders.ts`,
  `src/farmbench/engine/tillage-policy.ts`.
- Cultivation settlement: `src/farmbench/engine/crop-operations.ts`
  (`applyFieldOperationCompletion`, `tillPassQuality`, `tillWeedMultiplier`,
  `compactionAfterPass`) and `src/farmbench/engine/crop-interventions.ts`
  (`plantingSeedbedFactor`).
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

- One transient filesystem `NotFound` on a write to the target folder was
  retried successfully; no EIO on any audited path. No path was skipped.

## Declared replay identity (for a later probe)

seed `farmer-bench-audit-field-cultivator-15ft`, ruleset `standard`, opening
scenario `default` (40-acre starting lease), horizon 365 days.
