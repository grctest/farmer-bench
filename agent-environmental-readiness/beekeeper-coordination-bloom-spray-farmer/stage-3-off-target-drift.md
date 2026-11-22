# Stage 3 — Off-target drift

The codebase has two unrelated notions of "drift". The label engine models off-target droplets as a wind-direction/speed problem against sensitive neighbours; the apiary tick models hive poisoning as a seeded 10%-per-day roll whenever an active spray order exists and hives are placed `spray_adjacent`. They are not connected. A calm, label-clean spray can still poison adjacent hives, and a windy drift-toward-hives spray is no more likely to do so. Drift exposure is reachable and mutates state, but it is uncalibrated to the drift mechanics the docs describe.

## What works

- `driftOffTarget` (`src/farmbench/engine/application-constraints.ts:282-288`) is the documented directional check: `windTowardSensitive === true && windMph >= DRIFT_MIN_WIND_MPH`. `DRIFT_MIN_WIND_MPH = 5` (`:17`). It is exercised in `checkApplicationLabel` (`:350-355`) and `applicationViolationReasons` (`:1105-1107`). [[lat.md/compliance-trade#Application label checks]]
- `windTowardSensitive` is genuinely derived from geography and weather: `nearestSensitiveNeighbour(state)` (`community.ts:234-250`) returns the closest beekeeper/water/sensitive-crop/town neighbour, its bearing is converted to degrees, and the delta against `dailyWeather(...).windDirectionDeg` must be ≤45° (`work-order-label-checks.ts:128-149`). [[lat.md/weather#Field weather]]
- `driftComplaintRisk` (`community.ts:215-231`) weights beekeeper/sensitive neighbours by distance (0.2 within 1 km, 0.08 beyond) and caps at 0.9; `nearestSensitiveNeighbour` targets the complainant in `applyCommunityComplaintEvents` (`community.ts:313-318`). [[lat.md/community-welfare#Community standing]]
- The apiary system does model real drift *exposure*: in `createApiarySystem` (`bees.ts:628-634`) it detects active spray work orders (`operation === 'spray'`, `status === 'active'` or complete on the current tick), and for `spray_adjacent` colonies it rolls `uniform(seed, 'apiary', day, rngPhaseCoordinate(..., 'spray_drift', colony.id), 0) < rules.spray_drift_exposure_probability` (`bees.ts:688-707`), guarded by `lastDriftExposureOrdinal !== currentDayOrdinal` so it fires at most once per colony-day. Catalog values: probability `0.1`, health loss `5` (`catalog/data/apiary/apiary.json`). [[lat.md/enterprise-economics#Apiary quality]]

## What is broken or missing for an AI agent

- **The two drift paths never meet.** The label drift cut (`driftOffTarget`) only produces a `spray_drift` violation/priced warning (`work-order-label-checks.ts:58-59,177-187`); it is never read by `createApiarySystem`. The apiary drift roll never reads wind speed/direction, distance to the neighbour, buffer, or label drift status. There is no single quantity an agent can act on to reduce drift exposure except moving hives out of `spray_adjacent`.
- **Exposure is independent of actual application conditions.** Poisoning can happen on a calm day with no drift warning; conversely a high-wind pass toward hives gives no extra exposure probability. The real-world lever the prompt asks about — off-target drift reaching adjacent hives — is simulated as an unconditional daily lottery.
- **No wind/buffer input to the exposure gate.** `spray_adjacent` is a static placement string (`isApiaryPlacement` allows `yard | near_bloom | spray_adjacent`, `registry-livestock-bees-actions.ts:62-70,1002-1007`); there is no metres-to-field distance on the colony or seam that `driftOffTarget`/`complaintLikely` could use.
- **Once-per-day dedup uses a persisted ordinal but no exposure intensity.** `lastDriftExposureOrdinal` (`bees.ts:648,686,693,922-924`) prevents repeated rolls the same day but records no dose, so multiple spray passes in a day are indistinguishable from one.
- **Notification does not affect drift.** `notifyPollinators` writes a hygiene notice (`sprayer-hygiene.ts:383-413`); `createApiarySystem`'s drift branch does not consult notices at all (it reads only placement, active spray orders and the RNG). See stage 5.

## How to fix

- Drive the apiary exposure gate from the same drift inputs as the label: compute `windTowardSensitive` and `windMph` at application time (reuse `dailyWeather` and `nearestSensitiveNeighbour` from `work-order-label-checks.ts:128-149`), persist them on the spray work order effect data, and have `createApiarySystem` use them (plus a per-seam distance from `ApiarySeamState`) to scale `spray_drift_exposure_probability`. Make a notified/buffered/dawn pass reduce that probability deterministically.
- Add a `driftExposureMm`/`driftDose` field to the colony/seam, accumulate per pass rather than deduping at one roll per day, and surface it in `ApiaryObservation` and `get_apiary_quality` so the agent sees the dose before the standing hit lands.
- Wire the `DRIFT_OFF_TARGET` label cut into the exposure branch (a blocked/rejected pass should not poison hives), and emit a pre-spray `drift` alert with `enablingTool: 'manage_bees action:reposition'`.
- Replace the "estimate / low confidence" apiary drift parameters (`apiary.json` provenance) with calibrated values once a counterfactual test shows adjacent hives lose materially more honey than yard hives under the same spray schedule.

## Evidence

Source-verified: `application-constraints.ts:17,282-288,350-355,1105-1107`; `work-order-label-checks.ts:128-149,58-59,177-187`; `community.ts:215-231,234-250,313-318`; `bees.ts:628-634,648,686-707,922-924`; `registry-livestock-bees-actions.ts:62-70,1002-1007`; `catalog/data/apiary/apiary.json`. Runtime probe unavailable (environment EIO), see folder README.
