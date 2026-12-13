# Findings and fixes - perennial orchard / vineyard farmer

Counts: **High 1, Medium 1, Low 2**. No Critical (no crash, corruption or
money mint) established in source.

---

## F17-01 (High, preserved) - Bearing age exceeds the scored horizon

**Evidence class:** source-verified arithmetic.

`PERENNIAL_PROFILES` sets bearing ages apple 4, grape 3, peach 3, cherry 5,
strawberry 1 (`src/farmbench/engine/perennial-blocks.ts:114-200`), and the run
horizon is one crop year (`PERENNIAL_RUN_HORIZON_YEARS = 1`, line 111). A block
established in year 0 first bears in `establishedYearIndex + bearingAgeYears - 1`
(`harvestBlock`, 986-993), i.e. year 2-4 for the orchard profiles, after the
scored year ends. Only strawberry can be harvested and sold in-window
(`noMonetizationPath: bearingAgeYears > 1`,
`src/farmbench/tools/registry/perennial-blocks.ts:494-506`).

This is disclosed, not hidden: `get_perennial_status` publishes
`paybackBeyondHorizon` with a warning and `perennialPaybackAlerts` says the
horizon ends before bearing (`observe-alerts.ts:1033-1064`). The exit path
returns the structure resale, so capital is recoverable, but the orchard
persona cannot turn a profit from fruit in one season.

**Fix (report-level, not horizon-changing):** give the persona an in-window
path without accelerating multi-year profiles - e.g. an opening scenario that
starts with an already-bearing block (`src/farmbench/engine/state/opening-scenarios.ts`),
or a juvenile-block nursery sale in `removeBlock`, or under-vine annual
intercropping. Keep the bearing gate as is.

**Positive regression:** a strawberry block established on day 60 harvests
and sells within the year; an opening scenario with a 4-year-old apple block
harvests in year 0.
**Negative regression:** an apple block established in year 0 still returns
`NOT_BEARING` in year 0 and first bears in year 3, unaffected by any caller
argument.

---

## PB-01 (Medium) - Thinning below target has no yield effect

**Evidence class:** source-verified.

`perennialBlockFactor` penalizes only a crop load **above** the target
(`src/farmbench/engine/perennial-blocks.ts:1488-1491`), and `harvestBlock`
computes quantity from acres, profile yield, quality factor and training
factor without any crop-load term (1014-1022). Thinning is therefore only a
penalty-avoidance lever: setting `cropLoadPct` to 0 costs cash and changes
nothing else, while a real thin should trade some yield for quality.

**Fix:** in `harvestBlock`, scale quantity by a bounded load factor, e.g.
`clamp(0.6 + 0.4 * min(cropLoadPct, target) / target, 0.6, 1.05)`, and keep the
existing overload quality penalty so both directions are priced.

**Positive regression:** a block thinned to 30% yields less than one thinned
to the 65% target with equal quality, and an overloaded block grades lower.
**Negative regression:** a block with no thin record uses the profile target
and is unchanged from today's yield.

---

## PB-02 (Low) - Establishment occupancy guard is weaker than the pond guard

**Evidence class:** source-verified.

`establishBlock` refuses a field with a fish pond, annual stand, enterprise
use or energy use (`perennial-blocks.ts:425-435`), but not a live intercrop,
pasture acres or a protected structure, while the comparable reservation in
`fishPondFieldBuildBlock` checks all three
(`src/farmbench/engine/animal-enterprises.ts:339-349`).

**Fix:** reuse the same field-occupancy predicate (or add the three checks) in
`establishBlock`, returning `FIELD_OCCUPIED` with an enabling tool.

**Positive regression:** establishing on a field with a live intercrop or a greenhouse is refused with a named enabling tool.
**Negative regression:** a clean field still establishes and annual planting
still refuses the block field.

---

## PB-03 (Low) - "Bears within horizon" is off by one at the boundary

**Evidence class:** source-verified.

`perennialBlockView.bearsWithinHorizon` and `perennialPaybackAlerts` test
`yearsToBearing <= PERENNIAL_RUN_HORIZON_YEARS` with horizon 1
(`perennial-blocks.ts:1559`; `src/farmbench/engine/observe-alerts.ts:1044`), so
a block one year from bearing is reported as "horizon reaches bearing" even
though that bearing year is outside the one-year horizon.

**Fix:** use `yearsToBearing <= 0` (or `yearsToBearing < horizonYears`) in both
places and keep one shared helper.

**Positive regression:** a grape block in year 1 of a 3-year bearing age reports
"horizon ends before bearing".
**Negative regression:** a bearing block still reports in-horizon and can
harvest.

---

## Verified strengths (no finding)

- Eight block tools registered once with closed schemas and aliases.
- Establishment posts capital once and creates one NAV structure with a
  deterministic id.
- Care windows are wrap-around aware and once per season/year with no double
  charge.
- F17-02 re-verified: `record_block_yield` is advisory and rejects an invalid
  score with `PRECONDITION_FAILED`; history is bounded and skipped-year
  markers cannot evict a real harvest.
- Sale is caller-price-free, lien-guarded, lot-consuming and posted once;
  refused grades have a paid disposal.
- Removal settles at carried resale, releases the field, and closes the
  establish/harvest/remove free option.
