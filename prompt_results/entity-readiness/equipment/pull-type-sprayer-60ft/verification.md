# Verification: Pull-type sprayer (60 ft) (`sprayer_pull_60ft`)

## What was verified

- Catalog row `sprayer_pull_60ft` in `src/farmbench/catalog/data/equipment.json`
  (2,200,000 / 1,155,000 / 49,500¢, lead 7, 75 hp, 18.3 m, 7 ac/h, T1, `spray`),
  the starting-fleet unit (condition 60, 800,000¢ resale) and
  `src/farmbench/catalog/equipment.ts`.
- Acquisition/lease/idempotency: `src/farmbench/tools/registry/machinery.ts`,
  `src/farmbench/engine/equipment-acquisition.ts`,
  `src/farmbench/engine/machinery-system.ts`.
- Compatibility/dispatch: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/scheduler/machine-capability.ts`,
  `src/farmbench/engine/scheduler/index.ts`.
- Capacity: `areaRateAcH` override and `advanceWorkOrder`.
- Spray booking and label gates: `src/farmbench/tools/registry-work-orders.ts`,
  `src/farmbench/tools/work-order-label-checks.ts`,
  `src/farmbench/tools/work-order-planning.ts`.
- Spray settlement and crop effect: `src/farmbench/engine/crop-operations.ts`,
  `src/farmbench/engine/crop-interventions.ts`,
  `src/farmbench/engine/agronomy-spray-efficacy.ts`,
  `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/agronomy.ts`.
- Calibration and drift: `src/farmbench/engine/calibration.ts`,
  `src/farmbench/engine/machinery-system.ts`.
- Hygiene, pollinator notice, residue, lay-up drain:
  `src/farmbench/engine/sprayer-hygiene.ts`,
  `src/farmbench/tools/registry/sprayer-hygiene.ts`.
- Wear/repair/lay-up/resale/NAV: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/machinery-system.ts`,
  `src/farmbench/tools/registry/machinery-repair.ts`,
  `src/farmbench/tools/registry/machinery-auction.ts`,
  `src/farmbench/engine/scoring.ts`.
- Design intent: `lat.md/machinery-labor.md`, `catalog-loaders.md`,
  `catalog-domains.md`, `crop-operations.md`, `precision-agronomy.md`,
  `crops.md`, `land-water.md`, `scheduler.md`, `season-workflows.md`,
  `tool-plumbing.md`, plus `README.md`/`CHANGELOG.md` as directed.

## What was not run

- No `bun test`, full check chain, dispatcher probe or live model provider.
- No fixed-seed 365-day run. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` file was modified.

## Environment

- Workspace `/workspace/farmer-bench` read cleanly; no EIO on any audited path.

## Declared replay identity (for a later probe)

seed `farmer-bench-audit-sprayer-60ft`, ruleset `standard`, opening scenario
`default` (40-acre starting lease), horizon 365 days.
