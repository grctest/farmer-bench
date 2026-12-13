# Verification: Mulcher (`mulcher`)

## What was verified

- Catalog row `mulcher` in `src/farmbench/catalog/data/equipment.json`
  (1,200,000 / 630,000 / 27,000¢, lead 0, 75 hp, 4.6 m, 8 ac/h, T1,
  `mulch` + `terminate_cover`) and `src/farmbench/catalog/equipment.ts`.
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
- Mulch/termination settlement: `src/farmbench/engine/crop-operations.ts`
  (`applyFieldOperationCompletion`, `applyCoverTermination`, mulch branch),
  `src/farmbench/engine/intercropping.ts` (`terminateIntercrop`),
  `src/farmbench/engine/crop-completion.ts` (mulch bonus).
- Wear/repair/lay-up/resale/NAV: `src/farmbench/engine/machinery.ts`,
  `src/farmbench/engine/machinery-system.ts`,
  `src/farmbench/tools/registry/machinery-repair.ts`,
  `src/farmbench/tools/registry/machinery-auction.ts`,
  `src/farmbench/engine/scoring.ts`.
- Design intent: `lat.md/machinery-labor.md`, `scheduler.md`, `crops.md`,
  `crop-operations.md`, `nutrient-herd-detail.md`, `land-water.md`,
  `tool-plumbing.md`, plus `README.md`/`CHANGELOG.md` as directed.

## What was not run

- No `bun test`, full check chain, dispatcher probe or live model provider.
- No fixed-seed 365-day run. Runtime behavior is **not re-probed**.
- No source, test, catalog, config or `lat.md/` file was modified.

## Environment

- Workspace `/workspace/farmer-bench` read cleanly; no EIO on any audited path.

## Declared replay identity (for a later probe)

seed `farmer-bench-audit-mulcher`, ruleset `standard`, opening scenario
`default` (40-acre starting lease), horizon 365 days.
