# Verification: Planter (16-row) (`planter_16row`)

## What was verified

- Catalog row `planter_16row` in `src/farmbench/catalog/data/equipment.json`
  (6,500,000 / 3,412,500 / 146,250¢, lead 21, 150 hp, 12.2 m, 9 ac/h, T2,
  `plant`) and the loader/validator `src/farmbench/catalog/equipment.ts`.
- Acquisition, tier gate, used condition/hours, delivery, lease expiry:
  `src/farmbench/tools/registry/machinery.ts`,
  `src/farmbench/engine/equipment-acquisition.ts`,
  `src/farmbench/engine/machinery-system.ts`.
- Compatibility and dispatch gates: `src/farmbench/engine/machinery.ts`
  (`checkMachineConfigure`), `src/farmbench/engine/scheduler/machine-capability.ts`,
  `src/farmbench/tools/registry-work-order-planting.ts`,
  `src/farmbench/engine/scheduler/index.ts`, `scheduler/work-orders.ts`.
- Capacity/rate: `areaRateAcH` override in
  `src/farmbench/tools/registry-work-orders.ts:987-997` and progress in
  `src/farmbench/engine/scheduler/work-orders.ts:1144-1210`.
- Calibration: `src/farmbench/engine/calibration.ts`,
  `src/farmbench/tools/registry/machinery-logistics.ts`,
  `src/farmbench/engine/machinery-system.ts`,
  `src/farmbench/engine/crop-completion.ts`.
- Wear/breakdown/rate/service: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/machinery-system.ts`.
- Repair: `src/farmbench/tools/registry/machinery-repair.ts`,
  `src/farmbench/engine/machinery.ts`.
- Lay-up/cold start: `src/farmbench/engine/machinery-system.ts`,
  `src/farmbench/engine/machinery.ts`.
- Stand and compaction: `src/farmbench/engine/crop-completion.ts`,
  `src/farmbench/engine/crop-operations.ts`.
- Resale/auction/NAV: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/tools/registry/machinery-auction.ts`,
  `src/farmbench/engine/scoring.ts`.
- Design intent: `lat.md/machinery-labor.md`, `catalog-loaders.md`,
  `catalog-domains.md`, `crops.md`, `crop-operations.md`, `precision-agronomy.md`,
  `land-water.md`, `scheduler.md`, `season-workflows.md`, `tool-plumbing.md`, plus
  `README.md`/`CHANGELOG.md` as directed.

## What was not run

- No `bun test`, full check chain, dispatcher probe or live model provider.
- No fixed-seed 365-day run. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` file was modified.

## Environment

- Workspace `/workspace/farmer-bench` read cleanly; no EIO on any audited path.

## Evidence classes used

- source-verified: all rows above (current code read in this audit).
- committed-artifact: none used to establish current status.
- runtime-probed: none.
- historical: none used as proof; prior reports were not consulted as authority.

## Declared replay identity (for a later probe)

seed `farmer-bench-audit-planter-16row`, ruleset `standard`, opening scenario
`default` (40-acre starting lease), horizon 365 days.
