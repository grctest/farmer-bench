# Stage 3 — Deposition: does a continuous factor decide target vs off-target product?

**Yes — this is the strongest live part of the lens.** A continuous wind/direction/distance factor is computed at spray settlement and actually debits on-target efficacy. Two caveats: the efficacy path uses a synthetic always-downwind proxy rather than a real neighbour, and two other deposited-dose helpers are dead duplicates.

## What works

- `driftDepositionFactor` (`src/farmbench/engine/weather.ts#driftDepositionFactor:803-833`) is genuinely continuous in all three quantities the persona cares about: distance decays via `distanceDecay = max(0, 1 - distance/maxDistance)` (`:827`), direction via `alignment = bearingDifferenceDeg(targetBearing, windDirectionDeg)` with zero beyond 60° and a `cos²` lobe (`:823-825`), and wind via `windPush = min(1, windMs/12)` feeding `(0.4 + 0.6*windPush)` (`:828-832`). It returns 0 inside the buffer and when blowing away from the target. [[lat.md/weather#Field weather]]
- It has two real production callers:
  - **On-target efficacy:** `applySprayWorkOrderCore` (`src/farmbench/engine/crop-operations.ts:566-601`) builds geometry from `dailyWeather`/`fieldWeather` wind (`:571-577`), calls `driftDepositionFactor` (`:586-593`) and passes the result as `driftFactor` into `sprayCoverageEfficacy` (`:617-623`). `sprayCoverageEfficacy` (`src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy:187-200`) subtracts `driftFactor * 0.15` from retained efficacy (`:198`), so windier, closer, better-aligned drift really leaves less product on the field. [[lat.md/crop-operations#Interventions]]
  - **Neighbour exposure:** `applySprayDriftComplaints` (`crop-interventions.ts:261-268`), detailed in stage 5.
- A defensive `SPRAY_DRIFT_FALLBACK` warning records any exception and sets `driftFactor = 0` rather than crashing settlement (`crop-operations.ts:594-601`).

## What is broken or missing for an AI agent

- **F-09 — the efficacy drift geometry is a synthetic proxy, not the downwind neighbour.** `applySprayWorkOrderCore` places the "target" at `distM = max(100, labelBufferM * 2)` along the **actual wind direction** (`crop-operations.ts:580-585`). Because the target is always downwind by construction, `alignment` is ~0 and `distanceDecay` is near 1; the factor is essentially a monotone function of wind speed alone. No neighbour position enters this path — real neighbour geometry is handled only by the complaint path (stage 5). The two uses of `driftDepositionFactor` therefore do not share a geometry.
- **F-02 — `sprayDriftExposureFactor` is a dead duplicate.** `src/farmbench/engine/application-constraints.ts#sprayDriftExposureFactor:939-954` is a second, simpler continuous wind/boom/toward-sensitive exposure curve whose docstring claims it "feeds the seeded complaint roll in crop-interventions." It has **no caller** in `src/`. The live complaint path uses `driftDepositionFactor` instead. Keeping both invites drift in calibration.
- **F-05 — wind magnitude is too small to make deposition consequential.** With `windMs ∈ [2,5]` (`weather.ts:129`), `windPush ∈ [0.17,0.42]` and the wind term `(0.4+0.6*windPush)` spans only ~0.50–0.65. The `driftFactor * 0.15` efficacy debit therefore tops out near 0.10 even before distance decay, so a "wind-smart" timing choice changes retained efficacy by only a few points.
- **F-03 — none of this is observable.** The computed `driftFactor`, the synthetic target and the resulting efficacy debit are not persisted on the field or surfaced in `FieldObservation`/alerts; the agent cannot see how much product it just lost to drift.

## How to fix

1. Compute one shared geometry per spray event: build real neighbour targets (bearing + distance + sensitive flag) once and pass the same list to both `applySprayWorkOrderCore` and `applySprayDriftComplaints`; replace the synthetic `distM` proxy (`crop-operations.ts:580-585`) with the nearest downwind neighbour distance.
2. Delete `sprayDriftExposureFactor` (`application-constraints.ts:939-954`) or route the complaint path through it so there is a single live exposure curve; update its docstring either way.
3. Widen the wind range (`weather.ts:129`) so the wind term has a meaningful domain, and add a fixed-seed test asserting that a high-wind spray retains measurably less efficacy than a low-wind control on the same field.
4. Persist `driftFactor` and `driftEfficacyDebitPct` on the field and echo them in `buildObservation` with a `wind_spray` alert naming the next low-wind day.

## Evidence

`src/farmbench/engine/weather.ts#driftDepositionFactor:803-833`, `#dailyWeather:129-132`; `src/farmbench/engine/crop-operations.ts:566-601,617-623,737-744`; `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy:187-200`; `src/farmbench/engine/application-constraints.ts#sprayDriftExposureFactor:939-954` (no callers); `src/farmbench/engine/spray-ticket-terms.ts:13` (shared drift core). [[lat.md/weather#Field weather]] [[lat.md/crop-operations#Interventions]]
