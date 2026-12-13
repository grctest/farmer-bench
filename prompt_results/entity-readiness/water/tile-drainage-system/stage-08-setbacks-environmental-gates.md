# Stage 8: Setbacks and environmental gates

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

- `fieldWaterSetbackCheck` (`src/farmbench/engine/water-rights.ts:1393-1429`):
  well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; efficacy 0.7
  on breach. Consumed at order time
  (`src/farmbench/tools/registry/field-work-irrigation-gates.ts:85-141`) and at
  settlement (`applyIrrigateCompletion`, `water-rights.ts:1821-1834`).
- Setback distances are produced by `fieldSetbackDistancesFromFeatures` /
  `withFieldSetbacks` (`water-rights.ts:1440-1469`).
- `fieldWaterBudgetView` (`water-rights.ts:2118-2194`) is read by
  `get_field_status` at `src/farmbench/tools/registry/observability.ts:637`.
  The "no live caller" premise in the prompt is stale: it is a live advisory
  reader and it never writes state. This is a documentation correction, not a
  defect.
- Yard-runoff routing defaults are contained: the standard Night path hardcodes
  `yardRunoffTowardDitch: false` and `contained: true`
  (`src/farmbench/engine/automation.ts:308-345`), so `yardRunoffRouting`
  (`tile-drainage.ts:686-709`) is dormant unless the opt-in containment input
  enables it.

Stage verdict: **fully functional**.
