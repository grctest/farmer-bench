# Verification: Baler + hay equipment (`baler_hay_equipment`)

## What was verified

- Catalog row `baler_hay_equipment` in
  `src/farmbench/catalog/data/equipment.json` (3,500,000 / 1,837,500 / 78,750¢,
  lead 7, 75 hp, 1.5 m, T1, `bale_straw` + `bale_forage`) and
  `src/farmbench/catalog/equipment.ts`.
- Bale order routing: `src/farmbench/tools/registry-work-order-forage.ts`,
  `src/farmbench/tools/registry-work-orders.ts`.
- Forage settlement, moisture, combustion, storage and calibration:
  `src/farmbench/engine/forage.ts`, `src/farmbench/engine/forage-constants.ts`,
  `src/farmbench/engine/storage-logistics.ts`,
  `src/farmbench/engine/calibration.ts`,
  `src/farmbench/engine/machinery-system.ts`.
- Contractor alternative: `src/farmbench/tools/registry/machinery/hire-contractor.ts`,
  `src/farmbench/engine/contractor-capacity.ts`.
- Compatibility/wear/repair/lay-up/resale/NAV: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/scheduler/machine-capability.ts`,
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

seed `farmer-bench-audit-baler-hay-equipment`, ruleset `standard`, opening
scenario `default` (40-acre starting lease), horizon 365 days.
