# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS (no committed evidence lane for this slice)
**Evidence:** source-verified + committed-artifact; runtime-probed: none.

## Contract

The prompt asks whether a fixed-seed 365-day year produces observable evidence
of correct zone reads, or whether the mechanic is cosmetic.
`lat.md/scoring.md#NAV and counterfactual evidence` and
`lat.md/scripts-and-tooling.md#Bench and docs` define the committed evidence
artifacts: `docs/reference/scripted-year-baseline.json` (the scripted year and
120 lens counterfactuals, recomputed by `scripts/check-reference-year.ts`), the
24-tick golden canary, and the validity harnesses.

## What the evidence shows

- **The fixed-seed 365-day reference never touches zone observability.**
  `src/farmbench/runner/scripted.ts#runScriptedFarmYears` contains no `zone`
  reference at all (grep over the file), and
  `docs/reference/scripted-year-baseline.json` contains zero occurrences of
  "zone". The scripted year therefore produces no `ZONE_COMPLETE`,
  `ZONE_STRESS_ALERT`, `get_zone_detail`, `get_grid_status` or
  `get_zone_alerts` evidence.
- No lifecycle driver, persona, scenario or lens references the zone read
  tools or zone scope (`grep` over `src/farmbench/runner/` is empty). The
  golden canary is a 24-tick no-op (`lat.md/testing.md#Golden runs`).
- The `v6` persona lens set is 24 lanes over ration/FCR, welfare, genetics,
  maintenance, herd health, PPE, price timing, tax, heat/cold and bulk timing
  (`lat.md/validity-evidence.md#Counterfactual lens harness`); none is a zone
  observability lane.

## What does settle

Zone-scoped work is not cosmetic at the engine layer: `plantZone`,
`advanceZoneTick`, `harvestZone` (`src/farmbench/engine/crop-zones.ts`), the
zone commits in `src/farmbench/engine/crop-zone-commit.ts` and the grid tick
(`src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState`) mutate and
settle real state, and zone stands feed NAV through
`src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` called from
`src/farmbench/engine/scoring.ts#cropAssetValues` (1469). The observability
layer over it is what is only partly functional.

## What is broken or missing

- **ZO-M11 (Medium): no evidence lane covers the slice.** There is no
  committed artifact or driver that would fail if zone paging, zone alerts or
  the legacy-fidelity claim regressed. The existing "legacy" test starts from a
  zoned opening, and the herd-page tests always pass an explicit limit (see
  [01-tool-exposure.md](01-tool-exposure.md)).
- **ZO-M1 (Medium): the paged NAV zone lines do not reconcile to the NAV they
  claim to audit.** `src/farmbench/engine/scoring.ts#computeDetailedNav`
  (1916-1937) documents "zone lines sum to growingCrops", but
  `zone-observability.ts#zoneGrowingLines` (151-261) is a parallel valuation:
  it does not apply the per-zone grid quality factor that
  `realism/zone-nav.ts#zoneCropValues` applies (zone-nav.ts:50-64), it
  apportions the whole-field stand differently when only some zones carry
  stands, and it does not borrow a field stand's valuation terms. The
  `get_nav_breakdown` tool pages those lines (observability.ts:1447-1521), so
  an agent auditing a zone's NAV sees a number that can differ from the
  scored bucket.
- **ZO-H2/ZO-M3:** the alert state itself is not settleable within the year
  (see [07-action.md](07-action.md)).

## Fix

- Add a fixed-seed zone-observability driver or persona that plants, scouts,
  sprays and harvests by zone, calls all four read tools, walks every page, and
  commits a hash-bearing artifact; make `check-reference-year`-style drift
  checking cover it.
- Reimplement `zoneGrowingLines` on top of `zoneCropValues` (one valuation
  authority) and assert `sum(zoneLines) === nav.growingCrops` inside
  `computeDetailedNav`.
- Add a legacy-shape golden observation hash with the realism module present
  and absent (including a treated herd).
