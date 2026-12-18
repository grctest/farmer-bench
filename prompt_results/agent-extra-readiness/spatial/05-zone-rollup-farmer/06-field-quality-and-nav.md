# Stage 6 — Field quality and NAV

**Question (prompt §3.6):** change one zone's quality; does field quality and total NAV move
by the correctly weighted amount in the same seeded run?

**Docs consulted:** `lat.md/scoring.md#NAV and outcomes` and `#Single-authority valuation
adjustments` (growing-crop mark is unhaircut `growingCropValueCents`, one authority);
`lat.md/simulation.md#Tick ordering` (agronomy slot runs before livestock/markets; grid tick
at the tail); `lat.md/spatial-realism.md#Grid truth` (closed quality reaches scoring through
`gridQualityFactorFor`).

## What works (source-verified)

- **The quality-to-NAV chain is live and deterministic.** Full chain:
  `tick.ts#runTick → agronomy.ts:2261 → grid-tick.ts#applyGridTickToState:1570 →
  (night) closeNightChunks:1326 → closeDayCell:1433 → qDay[cell]:1438 → cellsByZone:1473-1481 →
  qDayRollup:1482 → state.gridQuality.fields[fieldId].{qDay,qDayByZone}:1733-1740 →
  scoring.ts#cropAssetValues:1469 → realism/zone-nav.ts#zoneCropValues:50-64 → growing NAV →
  defaultPricers.cropValues:306 → computeNav → scoreFarmRun:1291`.
- **Field mean moves by acreage weights.** `qDayRollup.field` is
  `Σ(zoneMean × acres)/Σ acres` (`spatial-nutrients-spray-health.ts:1219-1225`), committed as
  `qDay` and read by `gridQualityFactorFor(state, fieldId)` (`grid-tick.ts:274-287`).
- **Per-zone quality scales the per-zone crop value**, so a zone's quality change does move
  the growing-crop part of NAV by that zone's acres × value × factor
  (`zone-nav.ts:50-64`) — provided the zone has a live, valued stand. The acres-weighted
  field factor is deliberately **not** applied a second time (`zone-nav.ts:66-68`).

## What is broken or missing for an agent

- **The NAV move is not observable as a delta.** No tool previews a zone action's field-
  quality and NAV delta, and no receipt shows settled before/after values. The agent can
  read `get_grid_status.liveGrid.lod.{fieldQDay,qDayByZone}` (`grid.ts:118-119`) and
  `get_nav_breakdown.totalCents` (`observability.ts:1487`) but cannot reconcile them because
  the zone lines omit the quality factor (see stage 5/01-orientation).
- **Zoned harvest settlement ignores the closed quality.** `crop-zone-commit.ts#settleZonedHarvest`
  (`:307-366`) and `crop-zones.ts#harvestZone` use the stand's own `cumulativeQuality`, never
  `state.gridQuality`/`qDayByZone` (grep: no matches in either module). So the factor that
  raises/lowers the *growing mark* is not carried into the *harvested lot value* that realises
  the crop. `gridQualityFactorFor` is only called from whole-field paths
  (`crop-completion.ts:1429`, `crop-completion-harvest.ts:658`, `observe-views.ts:3003`).
  A zone-quality change therefore moves NAV while the crop is standing, but not the settled
  sale value at harvest — the rollup "edge" does not survive to cash.
- **The effect is conditional on a valued zone stand.** With no planted zone stand,
  `zoneCropValues` returns null (`zone-nav.ts:31-33`) and only the whole-field path (which has
  no stand either) contributes — so a mid-season quality change on a bare zone has no NAV
  effect at all, with no tool explaining why.
- **Quality is committed only at Night** (`grid-tick.ts:1692-1740`), so intra-day reads of
  `qDayByZone` still show the previous close; the tool carries no `asOf` day in the quality
  block (`grid.ts:118-119`), although `GridQualityField` has `day`/`yearIndex`
  (`grid-tick.ts:243-244`).

## How to fix

1. Carry `gridQualityFactorFor(state, field.id, zone.id)` into `settleZonedHarvest` (and
   `harvestZone`) so the same zone quality that marked the growing crop prices the harvested
   lot; record the factor in the settlement receipt.
2. Add a dry-run zone action preview/receipt that computes
   `ΔfieldQDay = qDayRollup(...)field` and `ΔNAV = Σ_zones Δ(value × factor)` from the same
   helpers, with the acres and closed day, so the agent can verify "weighted amount" in one
   place.
3. Publish `asOf: { yearIndex, day }` with `qDayByZone`/`fieldQDay` in `get_grid_status`, and
   a `qualityFactor` column on NAV zone lines, so the agent can tell which close a value came
   from.

**Evidence:** source-verified — live chain listed above; harvest gap
`crop-zone-commit.ts#settleZonedHarvest:307-366`, `crop-zones.ts` (no `gridQuality`),
whole-field-only consumers `crop-completion.ts:1429`, `crop-completion-harvest.ts:658`.
No runtime probe (no fixed-seed dispatcher probe run per operator constraint).
