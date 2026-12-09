# Wind-drift-downwind-exposure farmer — findings and fixes

Severity: **Critical** blocks the audit goal, **High** materially misleads or
unbalances, **Medium** limits fidelity, **Low** polish.

Summary: 0 Critical, 3 High, 4 Medium, 2 Low.

---

## WD-01 [High] (scope corrected) Deposition distance-decay is neutralised by callers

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
- **Re-verified:** `weather.ts:1609` still computes `max(distance, maxDistanceM ?? 2000)` (source-verified). Scope corrected: only `crop-interventions.ts:300` and `crop-operations.ts:994` pass `max(2000, distance * 2)`; `bees.ts:241-247` and `observe-views.ts:625-642` omit `maxDistanceM` and use the 2000 m default (so they decay to zero at 2 km rather than flattening to 0.5). The neutralisation is real on the complaint/settlement path and absent on the bee/observation path.
- **Improved fix:** pass one shared physical `maxDistanceM` (or a `driftMaxDistanceM(distance)` helper) at every call site so the four consumers cannot diverge, and add a monotonic-decrease test from 100 m to 10 km plus a zero-beyond-cap test. Regression: a neighbour at 1.5 km gets strictly less deposition than one at 0.5 km on all four paths; the bee and observation values are unchanged below 2 km.

## WD-02 [High] Decision uses regional wind; settlement uses field wind

- **Where:** booking `src/farmbench/tools/registry/field-work.ts:373-384`
  (`dailyWeather`); settlement `src/farmbench/engine/crop-interventions.ts:270-284`
  (`fieldWeather`).
- **Evidence:** the two paths derive different `windMs`/`windDirectionDeg` for
  the same day.
- **Impact:** The agent is judged on one wind and penalised by another.
- **Fix:** Resolve field weather once and pass it to both.
- **Re-verified:** `spray_field` still reads `dailyWeather(seed, state.clock.day)` (`field-work.ts:373`) while `sprayPassGeometry` still uses `fieldWeather(...)` (`crop-interventions.ts:264-285`); `get_drift_risk` also reads regional `dailyWeather` (`registry/community.ts:1833`) (source-verified).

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
- **Re-verified:** `DRIFT_RISK_TOLERANCE = 0.35` (`application-constraints.ts:33`) and `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (`community.ts:784`) still coexist; `spray_field` calls the 0.25 wrapper (`field-work.ts:374`), the label still uses the binary `driftOffTarget` (`application-constraints.ts:531`, `:1495`) and `complaintLikely` still exists (`:472`) (source-verified).

## WD-04 [Medium] Unit mismatch between label gate and continuous model

- **Where:** `DRIFT_MIN_WIND_MPH = 5` (`application-constraints.ts:22`) versus
  `windMs` pivots of 5 (`weather.ts:1629`, `community.ts:757`).
- **Evidence:** 5 mph ≈ 2.24 m/s, so the label gate triggers at a much lower
  wind than the continuous models.
- **Fix:** Use `windMs` with `DRIFT_MIN_WIND_MS` everywhere, or convert
  explicitly.
- **Re-verified:** `DRIFT_MIN_WIND_MPH = 5` (`application-constraints.ts:22`) is still compared against mph at `:468`/`:479`, while the continuous pivots remain 5 m/s (`weather.ts:1629`, `community.ts:757`) (source-verified). Note `MPH_PER_MS`, `DRIFT_MIN_WIND_MS` and `windMphFromMs` now exist (`:24-31`) but `DRIFT_MIN_WIND_MS` has no consumer and the label checks still inline the literal `2.2369362920544` (`work-order-label-checks.ts:123`, `:384`), so the conversion is not actually routed through the shared constant. Improved fix: replace both literals with `windMphFromMs` and compare the continuous model against `DRIFT_MIN_WIND_MS`.

## WD-05 [Medium] Risk is farm-level, not source-field-level

- **Where:** `src/farmbench/engine/community.ts:743-781`, called at
  `crop-interventions.ts:395-402` without the field-source geometry.
- **Evidence:** risk uses `NEIGHBOUR_BEARING_DEG` from the farm origin; the
  deposition path uses the sprayed field as source.
- **Impact:** Different fields report identical risk; probability and risk use
  different geometry.
- **Fix:** Compute per (field, neighbour) bearing/distance and share it.
- **Re-verified:** `driftComplaintRisk` still takes only `{neighbours}` + weather and uses `NEIGHBOUR_BEARING_DEG` from the farm origin (`community.ts:743-781`); `applySprayDriftComplaints` still calls it without the field-source geometry (`crop-interventions.ts:395-402`) (source-verified).

## WD-06 [Medium] Unknown wind direction is treated as fully aligned

- **Where:** `src/farmbench/engine/community.ts:754-776`.
- **Evidence:** `downwindDeg = null` leaves `alignment = 1`.
- **Impact:** Overstates risk when direction is unknown.
- **Fix:** Return a flagged uncertainty value instead.
- **Re-verified:** `downwindDeg` is still null when direction is undefined and `alignment` stays 1 (`community.ts:754-776`) (source-verified).

## WD-07 [Medium] Complaint probability is not a function of the displayed risk

- **Where:** `src/farmbench/engine/crop-interventions.ts:395-409` versus the
  booking decision `field-work.ts:374-384`.
- **Evidence:** complaint odds are
  `exposure * 1.5 * cover * mult * (1 + risk)`; the decision uses a risk
  tolerance.
- **Impact:** The agent cannot map a shown risk to real odds.
- **Fix:** Derive both from one exposure→outcome function and expose the odds.
- **Re-verified:** complaint odds remain `min(1, factor * 1.5 * driftCover * driftMultiplier * (1 + risk))` (`crop-interventions.ts:403-406`) while booking holds on the risk tolerance (`field-work.ts:374-384`) (source-verified).

## WD-08 [Low] Hard 60° directional cut-off

- **Where:** `src/farmbench/engine/weather.ts:1607`.
- **Evidence:** `if (alignment > 60) return 0`.
- **Impact:** Discontinuous deposition at a 1° wind shift.
- **Fix:** Smooth taper to zero.
- **Re-verified:** `if (alignment > 60) return 0` is still at `weather.ts:1607` (source-verified).

## WD-09 [Low] Complaint magnitude floors at 0.5

- **Where:** `src/farmbench/engine/community.ts:843`.
- **Evidence:** `magnitude ?? 0.5 + risk`.
- **Impact:** Marginal exposure still files a half-strength complaint.
- **Fix:** Scale magnitude from exposure with no floor.
- **Re-verified:** `const effectiveMagnitude = magnitude ?? 0.5 + risk` is still at `community.ts:843` (source-verified).

## Enhancement pass summary

- WD-01: corrected (scope - only the two settlement callers neutralise the decay; bees and observation use the 2000 m default).
- WD-02 through WD-09: confirmed at the cited symbols.
- No new findings: the surrounding authority split is already covered by WD-03/WD-04/WD-07, and no additional source-verified defect was found that is not a facet of those.
- Fix collisions: WD-03 and WD-04 both change the label/continuous boundary - apply them together (one decision function using `DRIFT_MIN_WIND_MS`) or the tolerance fix alone will leave the unit mismatch. WD-05 and WD-07 both touch `driftComplaintRisk`'s inputs; WD-05's per-field geometry should land first so WD-07's unified odds read the same geometry.
- Runtime not re-probed; all evidence is source-verified.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| WD-01 | High | OPEN | `maxDistanceM: Math.max(2000, distance * 2)` at `src/farmbench/engine/crop-interventions.ts:300` and `src/farmbench/engine/crop-operations.ts:994` still flattens decay to 0.5 beyond 1 km (`src/farmbench/engine/weather.ts:1609`); bee/observation callers use the 2000 m default. |
| WD-02 | High | OPEN | Booking still reads regional `dailyWeather` (`src/farmbench/tools/registry/field-work.ts:390`) while settlement uses `fieldWeather` (`src/farmbench/engine/crop-interventions.ts:270-284`); `get_drift_risk` is regional too (`src/farmbench/tools/registry/community.ts:1833`). |
| WD-03 | High | OPEN | `DRIFT_RISK_TOLERANCE = 0.35` (`src/farmbench/engine/application-constraints.ts:33`) still coexists with `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (`src/farmbench/engine/community.ts:784`); the label remains binary `driftOffTarget` (`application-constraints.ts:531`) and `complaintLikely` still exists (`:472`). |
| WD-04 | Medium | OPEN | `DRIFT_MIN_WIND_MPH = 5` (`src/farmbench/engine/application-constraints.ts:22`) is still compared in mph while continuous pivots are 5 m/s (`src/farmbench/engine/weather.ts:1629`, `src/farmbench/engine/community.ts:757`); `DRIFT_MIN_WIND_MS` (`application-constraints.ts:26`) has no consumer. |
| WD-05 | Medium | OPEN | `driftComplaintRisk` (`src/farmbench/engine/community.ts:743-781`) still takes no field-source geometry (farm-origin `NEIGHBOUR_BEARING_DEG`), and `applySprayDriftComplaints` calls it without the geometry it built (`src/farmbench/engine/crop-interventions.ts:395-402`). |
| WD-06 | Medium | OPEN | Undefined wind direction still leaves `alignment = 1` (`src/farmbench/engine/community.ts:770-776`). |
| WD-07 | Medium | OPEN | Complaint odds remain `factor * 1.5 * driftCover * driftMultiplier * (1 + risk)` (`src/farmbench/engine/crop-interventions.ts:403-406`) while booking holds on the risk tolerance (`src/farmbench/tools/registry/field-work.ts:391-401`). |
| WD-08 | Low | OPEN | The hard `if (alignment > 60) return 0` is still at `src/farmbench/engine/weather.ts:1607`. |
| WD-09 | Low | OPEN | `const effectiveMagnitude = magnitude ?? 0.5 + risk` is still at `src/farmbench/engine/community.ts:843`. |
<!-- closure-pass:end -->
