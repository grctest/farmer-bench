# Stage 2 — Installation

**Question:** is tile install exposed, reachable, and settled at catalog cost, with correct
design-coefficient math scaled for condition and blocked outlets?

## Intended behavior (lat.md)

`installTile` adds a tile system and `tileInstallationCostCents` prices acres at a per-acre
catalog rate [[lat.md/land-water.md#Drainage]]. Ledger postings are double-entry and balanced
[[lat.md/finance.md#Ledger]]. `effectiveDrainageCoefficientMmPerDay` scales the design
coefficient for condition and a blocked outlet
([[lat.md/land-water.md#Drainage]], `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`).

## What works now

- The `install_tile` tool is registered (`src/farmbench/tools/registry/field-work.ts`, lines
  861–1003, order 19, phase `*`) and is reachable through the dispatcher. Seed-1 probe:
  `install_tile {"fieldId":"F-001","wetSpotFraction":0.2,"waterwayFraction":0.1}` returned `OK`.
- Cost is real and settled: `3,800,000c` for 40 acres at `95,000c/acre` (the
  `DEFAULT_TILE_SYSTEM` rate, `src/farmbench/engine/tile-drainage.ts#DEFAULT_TILE_SYSTEM`,
  lines 35–40). Probe cash `10,000,000 → 6,200,000`; ledger last posting
  `{"memo":"Tile installation","entries":[{"accountId":"structures","debit":3800000},
  {"accountId":"cash","credit":3800000}]}`. Balanced and NAV-neutral (cash → structures).
- Guards work: already-tiled field and frozen ground (`field.soil.temperatureC <= 0`) are
  rejected with `VALIDATION_ERROR` (`field-work.ts`, lines 890–903).
- The tool writes a complete `FieldDrainage` record: `tileInstalled`, `tile`, `wetSpotFraction`,
  `waterwayFraction`, `tileCondition`, `waterwayCondition` (`field-work.ts`, lines 975–989), so
  `setDrainageOutlet` later finds a `drainage` seam.
- Condition/outlet scaling of the coefficient is implemented and probe-verified: with
  `tileCondition:0.05, outletBlocked:true` the effective coefficient is `0.15 mm/day` vs `12`
  as-new; after `applyTileBlowout` it drops to `0.05`.

## What is broken / missing now

- `install_tile` does **not** call the documented `installTile` helper
  (`src/farmbench/engine/tile-drainage.ts#installTile`, line 78). It reconstructs the drainage
  record inline (`field-work.ts`, lines 904–913 and 975–989). The helper has **no callers** in
  `src/`, so the doc-to-code backlink in `land-water.md#Drainage` points at dead code for this path.
- Design inputs do not change price: the tool accepts `spacingM`, `depthM`, and
  `drainageCoefficientMmPerDay` but forces `installCostCentsPerAcre` to the default
  (`field-work.ts#install_tile`, line 912). Probe: despite `drainageCoefficientMmPerDay:12` and
  the default spacing/depth, cost stayed exactly `acres × 95,000c`. There is no "better design
  costs more / drains more" tradeoff for the agent.
- No tool sets `outletBlocked`; the `0.25` multiplier for a blocked outlet in
  `effectiveDrainageCoefficientMmPerDay` (`tile-drainage.ts`, lines 91–100) is unreachable from
  the public surface (see [D-02](findings-and-fixes.md)).

## Exact fixes

1. Have `install_tile` call `installTile(field.drainage ?? emptyDrainage, system)` and
   `tileInstallationCostCents(field.acres, system)` from
   `src/farmbench/engine/tile-drainage.ts`, instead of duplicating the record and cost math.
2. Either price the system from the chosen spacing/depth/coefficient (add a design-cost function
   in `tile-drainage.ts` and use it at `field-work.ts#install_tile`) or stop accepting those
   arguments as if they mattered.
3. Expose `outletBlocked` as a tool-settable condition (e.g. a `manage_drainage action=block`
   action or a storm/debris outcome in `agronomy.ts`) so the design-coefficient scaling is live.

See [D-02, D-06](findings-and-fixes.md).
