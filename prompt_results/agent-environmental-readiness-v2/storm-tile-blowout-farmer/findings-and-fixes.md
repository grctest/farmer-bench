# Findings and fixes

Ranked by severity. Each finding carries an id, severity, evidence class, file/symbol, why, an exact
fix, and positive + negative regression scenarios.

## F-49-H1 — Repair never restores the grassed waterway degraded by a blowout

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` (`:583-585`),
  `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` (`:591-599`)
- Why: `applyTileBlowout` multiplies `waterwayCondition` by 0.7 (floor 0.2), but `repairTileBlowout`
  only clears `tileBlowout`/`outletBlocked` and lifts `tileCondition`. The waterway stays degraded for
  the rest of the run, so `waterwayConveyanceShare` and `waterwaySedimentLossForField`
  (`tile-drainage.ts:361-365`, `643-658`) keep producing elevated erosion and the Night soil debit
  (`agronomy.ts:1468-1484`) keeps charging it. The agent pays the repair bill but does not get a full
  repair.
- Exact fix: in `repairTileBlowout` return
  `{ ...field, tileBlowout: false, outletBlocked: false, tileCondition: Math.max(0.9, field.tileCondition ?? 1), waterwayCondition: Math.max(0.9, field.waterwayCondition ?? 1) }`.
  Optionally add a waterway-repair share to `tileBlowoutRepairCostCents`.
- Positive regression: after `applyTileBlowout` then `repairTileBlowout`, `waterwayCondition >= 0.9`
  and `waterwaySedimentLossForField` returns the as-new value.
- Negative regression: a field that was already `waterwayCondition = 0.3` before repair must not be
  silently raised to 1 by an unrelated action; only the repair path changes it, and it should be
  raised at most to its pre-blowout value if that is tracked, otherwise to 0.9.

## F-49-M1 — Waterway sediment loss only computed for tiled managed fields

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/agronomy.ts:1460-1467`
- Why: `managedField && drainage?.tileInstalled === true` gates the waterway sediment term. A managed
  field with a degraded waterway but no tile records zero waterway sediment, so the erosion
  consequence is invisible for exactly the fields that have the least drainage protection. The
  kg/ha value is also not exposed in `get_drainage_status`.
- Exact fix: drop the `tileInstalled` condition (keep `managedField && waterwayFraction > 0`), and add
  the computed kg/ha to the `get_drainage_status` field row.
- Positive regression: an un-tiled managed field with `waterwayCondition < 1` produces a positive
  waterway sediment term and a Night soil debit.
- Negative regression: a field with `waterwayFraction = 0` produces zero waterway sediment and no
  debit.

## F-49-L1 — Drainage status advertises a non-existent enabling tool

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/infrastructure.ts:958`
- Why: for a healthy tiled field `enablingTool` is `'manage_water'`, but the registered
  water-operations tool is `manage_water_ops` (`lat.md/land-water.md:103`). An agent that follows
  the hint for outlet work calls a tool that does not exist.
- Exact fix: change the literal to `'manage_water_ops'`.
- Positive regression: `get_drainage_status` on a healthy tiled field returns
  `enablingTool: 'manage_water_ops'`, which resolves in the tool registry.
- Negative regression: a blown-out field still returns `enablingTool: 'repair_tile'` and an
  un-tiled field still returns `'install_tile'`.
