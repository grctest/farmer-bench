# Wind-drift-downwind-exposure farmer — findings and fixes

Severity: **Critical** blocks the audit goal, **High** materially misleads or
unbalances, **Medium** limits fidelity, **Low** polish.

Summary: 0 Critical, 3 High, 4 Medium, 2 Low.

---

## WD-01 [High] Deposition distance-decay is neutralised by callers

- **Where:** `src/farmbench/engine/weather.ts:1609`;
  `src/farmbench/engine/crop-interventions.ts:300`;
  `src/farmbench/engine/crop-operations.ts:994`.
- **Evidence:** `maxDistance = max(distance, maxDistanceM)`, and callers pass
  `maxDistanceM = max(2000, distance * 2)`. For distance > 1 km,
  `distanceDecay = 1 - distance/(2*distance) = 0.5`.
- **Impact:** Deposition stops depending on distance for far neighbours,
  contradicting the "continuous in distance" lens.
- **Fix:** Pass a fixed physical `maxDistanceM` (e.g. 2000) and add a
  monotonic-decrease test.

## WD-02 [High] Decision uses regional wind; settlement uses field wind

- **Where:** booking `src/farmbench/tools/registry/field-work.ts:373-384`
  (`dailyWeather`); settlement `src/farmbench/engine/crop-interventions.ts:270-284`
  (`fieldWeather`).
- **Evidence:** the two paths derive different `windMs`/`windDirectionDeg` for
  the same day.
- **Impact:** The agent is judged on one wind and penalised by another.
- **Fix:** Resolve field weather once and pass it to both.

## WD-03 [High] Multiple disagreeing drift authorities

- **Where:** binary label `src/farmbench/engine/application-constraints.ts:463-469`
  and `:531`; continuous `sprayDriftDecision` with
  `DRIFT_RISK_TOLERANCE = 0.35` (`application-constraints.ts:33`) vs
  `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (`community.ts:784`); binary
  `complaintLikely` (`application-constraints.ts:472`).
- **Evidence:** `spray_field` uses the 0.25 wrapper; other callers get 0.35; the
  label uses neither.
- **Impact:** The same spray can be held in one path and allowed in another; the
  "will there be a complaint" answer is binary in one place and continuous in
  another.
- **Fix:** One tolerance constant, one decision function, label delegates to it,
  retire `complaintLikely`.

## WD-04 [Medium] Unit mismatch between label gate and continuous model

- **Where:** `DRIFT_MIN_WIND_MPH = 5` (`application-constraints.ts:22`) versus
  `windMs` pivots of 5 (`weather.ts:1629`, `community.ts:757`).
- **Evidence:** 5 mph ≈ 2.24 m/s, so the label gate triggers at a much lower
  wind than the continuous models.
- **Fix:** Use `windMs` with `DRIFT_MIN_WIND_MS` everywhere, or convert
  explicitly.

## WD-05 [Medium] Risk is farm-level, not source-field-level

- **Where:** `src/farmbench/engine/community.ts:743-781`, called at
  `crop-interventions.ts:395-402` without the field-source geometry.
- **Evidence:** risk uses `NEIGHBOUR_BEARING_DEG` from the farm origin; the
  deposition path uses the sprayed field as source.
- **Impact:** Different fields report identical risk; probability and risk use
  different geometry.
- **Fix:** Compute per (field, neighbour) bearing/distance and share it.

## WD-06 [Medium] Unknown wind direction is treated as fully aligned

- **Where:** `src/farmbench/engine/community.ts:754-776`.
- **Evidence:** `downwindDeg = null` leaves `alignment = 1`.
- **Impact:** Overstates risk when direction is unknown.
- **Fix:** Return a flagged uncertainty value instead.

## WD-07 [Medium] Complaint probability is not a function of the displayed risk

- **Where:** `src/farmbench/engine/crop-interventions.ts:395-409` versus the
  booking decision `field-work.ts:374-384`.
- **Evidence:** complaint odds are
  `exposure * 1.5 * cover * mult * (1 + risk)`; the decision uses a risk
  tolerance.
- **Impact:** The agent cannot map a shown risk to real odds.
- **Fix:** Derive both from one exposure→outcome function and expose the odds.

## WD-08 [Low] Hard 60° directional cut-off

- **Where:** `src/farmbench/engine/weather.ts:1607`.
- **Evidence:** `if (alignment > 60) return 0`.
- **Impact:** Discontinuous deposition at a 1° wind shift.
- **Fix:** Smooth taper to zero.

## WD-09 [Low] Complaint magnitude floors at 0.5

- **Where:** `src/farmbench/engine/community.ts:843`.
- **Evidence:** `magnitude ?? 0.5 + risk`.
- **Impact:** Marginal exposure still files a half-strength complaint.
- **Fix:** Scale magnitude from exposure with no floor.
