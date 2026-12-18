# Stage 3 - Off-target drift

Evidence: source-verified unless labelled. No runtime probe was run.

## What works

- `driftOffTarget(windMph, windTowardSensitive)`
  (`src/farmbench/engine/application-constraints.ts` lines 461-467) refuses when
  wind is toward a sensitive target at or above `DRIFT_MIN_WIND_MPH` (5 mph), and
  it is enforced by `checkApplicationLabel` (lines 529-534) and the full scan
  (line 1489).
- `beeDriftExposureFactor` (`src/farmbench/engine/bees.ts` lines 203-262) computes
  a bounded 0..1 deposition from wind speed/direction, source field location,
  placement standoff and a seeded bearing jitter; it is used by the apiary tick
  (lines 1196-1208).
- Field observation publishes real drift geometry with wind and setback
  (`src/farmbench/engine/observe-views.ts` lines 797-864), and the apiary
  observation publishes placement-based exposure (`driftExposureForPlacement`,
  `src/farmbench/engine/apiary-quality.ts` lines 866-873; `observe-views.ts`
  lines 4356-4371; `foundation.ts` lines 888-891).
- Community drift risk shares one tolerance authority:
  `driftComplaintRisk` (`src/farmbench/engine/community.ts` lines 981-1029) and
  `sprayDriftDecision` (lines 1031-1052) with `SPRAY_DRIFT_RISK_TOLERANCE` 0.25,
  delegating to `application-constraints.ts#sprayDriftDecision`.
- Drift complaints settle against the neighbour's persisted standing and mirror
  reputation (`community.ts#recordNeighbourComplaint` lines 788-852).

## What is broken

- **No hive-field distance.** `beeDriftExposureFactor` ignores where the hive
  actually is; the target is always `source + wind bearing * placement standoff`
  (yard 1200 m / near_bloom 450 m / spray_adjacent 90 m,
  `BEE_DRIFT_STANDOFF_M` lines 196-200). Every colony is effectively adjacent to
  every sprayed field (Medium N1).
- **Only the first active spray is considered** (`bees.ts` lines 1082-1089),
  so parallel spray orders are invisible to drift (Low N6).
- **Drift rolls per phase, not per day.** The day-dedupe ordinal is stamped only
  on a successful roll, so an active spray re-rolls four times a day at 10% each
  (≈34% per day) instead of the catalog's 10% (`bees.ts` lines 1209-1231;
  `apiary.json` lines 29-30) (Medium N2).
- **Published exposure is not the settlement basis.** The placement readout is
  advisory; the tick's wind/jitter exposure is not published before the spray
  (Low L1, partially resolved).
- **Two weather authorities for one decision.** The pre-booking drift hold uses
  farm-level `dailyWeather` (`src/farmbench/tools/registry/field-work.ts` lines
  389-402) while the label gate uses field-local `sprayDecisionWeather`
  (`work-order-label-checks.ts` lines 95-104, 349-357) (Low N10).
- `driftOffTarget` is binary at the 5 mph floor even though deposition is
  continuous; this is the shared design of the wind-drift audit, not new here.

## Fix

Give `beeDriftExposureFactor` the hive field coordinates and derive source-target
distance/bearing from `fieldLocationFromId(seam.fieldId)` vs
`fieldLocationFromId(sprayFieldId)`; aggregate all active spray orders; stamp the
attempted day before the roll (or drop `phase` from the coordinate); publish the
per-hive exposure in the booking preview; use `sprayDecisionWeather` for the drift
hold.

## Verdict

**Functional but diffuse.** Drift reaches hives and is priced, but "adjacent" is a
placement constant rather than a location, and the published exposure cannot be
used to choose where to put hives.
