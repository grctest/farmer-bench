# Stage 7 — Profit

Compare diverse versus tight sequences under the same fixed seed through
work-order costs, crop quality/yield, graded-lot settlement, inventory and
dual-basis NAV; verify a second season, the four-season history bound,
year-boundary persistence, invariants and terminal settlement — without
assuming profitability.

Baseline (declared, **not executed**): seed 1 · `realism_v1` · `standard`
opening · 365-day horizon. Evidence class: **source-verified**; no runtime probe.
No fixed-seed run was authorized, so no profit figure is claimed.

## Trace of the economic channels

| Channel | Source | Effect on the planner's edge |
|---|---|---|
| Rotational quality pressure | `agronomy.ts:2071,2321` → `cumulativeQuality` → `grainTestWeightBand` → `harvestGrade` → lot grade → `settledLotPriceCents` (`market-sale-paths.ts:645`) | A tight rotation lowers quality → can lower grade → lowers realized lot value. This is the live economic lever. |
| Acceptance penalty into yield | `plantingRotationQuality` → `seedQuality` → `yieldPotential` (whole-field `crop-completion.ts` and zone `plantZone`) | A tight rotation lowers biological and harvested yield. |
| Continuous-corn ceiling | `harvestedYield(..., {fieldHistory, cropId})` at `crop-completion-harvest.ts:901` | Whole-field only; zoned corn skips it (R-04). |
| Work-order costs | seed expense at plant; machine fuel/wear via `tillagePolicyFor`; harvest cost | Rotation choices do not change per-operation pricing directly, only through crop/sequence choice. |
| Graded-lot settlement / inventory / NAV | `harvestToInventory` → `settledLotPriceCents`; `scoreFarmRun`; `computeNav` both bases | Rotation affects NAV through yield/quality and the inventory mark; plans never affect cash or NAV. |
| Diversity | none | `rotationDiversityIndex` has **no** economic effect (`stage-4-diversity.md`). |

## Second season and persistence

- **History bound:** `withFieldHistory` and the zone store slice to the most
  recent four seasons; `assertHistoryAndGradedLots` enforces ≤4,
  cropped-year uniqueness and monotone year order (field: one row per year;
  zone: one per `(cropId, yearIndex)`). The harvest summary keeps four crop
  years.
- **Year-boundary persistence:** `fieldHistory`/`zoneHistories` are not cleared
  at the year boundary; the carry-over marker (`writeCarryOverFieldMarker`) is
  written at plant for pumpkin/dry_bean and at day 365/night for the rest;
  harvest replaces a planting row with a yielded one. `latestCropPlan` ignoring
  the year (R-14) breaks the second-season planning read.
- **Invariants:** `assertStateInvariants` includes
  `assertHistoryAndGradedLots`, `assertCropAnimalCareState` (unique plan ids —
  this is what rejects the colliding amendment), `assertTillageState` and
  `assertFarmPlanState`. All run at the dispatcher boundary after every mutation.
- **Terminal settlement / scoring:** `scoreFarmRun` scores dual-basis NAV at the
  end of the year; rotation has no scored dimension of its own. Nothing in
  scoring reads a plan.

## Technical vs economic result

- **Technical support:** the whole-field penalty channels are live and settle
  into yield/quality/grade/value; the zoned path omits the continuous-corn
  ceiling; the acceptance gate is advisory and its strict branch is unreachable;
  zone history is hidden; the crop-plan amendment path can wedge on an id
  collision.
- **Economic result:** **not established.** A fixed-seed 365-day run comparing a
  diverse sequence with a tight sequence was not executed (no operator
  authorization). Source-only evidence cannot establish that the sequence edge
  clears work-order costs, nor that any seed is profitable for this persona.
  Diversity has no payout, so the planner's only realizable edge would be
  avoiding the rotation pressure/corn-ceiling discounts — a bound, not a proof.

**Stage verdict:** not verifiable economically; partially functional
technically (source-verified). No runtime claim.


---

**Post-remediation status (2026-12-31):** findings in this stage were implemented and verified; see the Implementation status section of [findings-and-fixes.md](findings-and-fixes.md). The audit trace above is preserved as the pre-remediation snapshot.
