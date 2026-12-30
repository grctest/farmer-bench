# 06 — Field quality and NAV

## Scope

Change one zone's quality; does field quality and total NAV move by the
correctly weighted amount in the same seeded run?

## What works

- **Field quality is acreage-weighted.** `qDayRollup` (`spatial-nutrients-spray-health.ts:1216`) produces `field = Σ(zoneMean × zoneAcres) / Σ zoneAcres`. Probe 2: 90 ac @ 0.2 + 10 ac @ 1.0 → 0.28 (not 0.60).
- **Total NAV follows the same weighting.** In probe 3's seeded run (36 ac Z-01, 4 ac Z-02), holding growing value constant and lowering only `qDayByZone`:
  - flat (1,1): NAV growing 710
  - big zone low (0.2,1): growing 189 → **−521c**
  - small zone low (1,0.2): growing 663 → **−47c**
  - the big-zone penalty is ~11× the small-zone penalty, matching the acreage ratio.
- **The same quality factor reaches harvest settlement.** `crop-completion.ts:1434` and `crop-completion-harvest.ts:735` call `gridQualityFactorFor(state, field.id, order.zoneId)` and apply it to the stand's `cumulativeQuality` before grading/valuing the lot.
- **Live write is visible.** `advance_one_day` through the dispatcher writes `state.gridQuality` at every Night close (probe 3: `qDayByZone` 0.974833 then 0.969558 as the season warms).

## What is broken or missing

- **Per-zone NAV lines do not move with the zone quality.** `get_nav_breakdown`'s `zones` section is built by `zoneGrowingLines` (`zone-observability.ts:164`), which ignores `gridQualityFactorFor`; probe 3 shows the same 651c/59c lines at both flat and big-zone-low quality. The total is right, the audit split is stale (see F-02).
- **The field `qDay` itself is not readable through the observation or zone readers** (see F-01); an agent can only see it via `get_grid_status` after a tick in the same process.

## Evidence

- `probes/probe-03-live-zone-nav.seed1.out` — NAV deltas, qDay trajectory, zone lines.
- `probes/probe-02-rollup-weighted.seed1.out` — field-weighted qDay.
- Source: `grid-tick.ts#qDayRollup` call; `scoring.ts#cropAssetValues`; `crop-completion.ts:1434`.

## Fix

Fix F-02 so the zone lines consume the same factor as the scored total, and optionally extend `reconcileNavBreakdown` with a zone-line sum check. Fix F-01 to surface `gridQuality` in the observation.

