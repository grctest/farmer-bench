# Findings and fixes — manure storage weather

All items are **source-verified**; no runtime probe was executed (`bun` unavailable in this shell).

## HIGH-1 — Finished compost never consults the state-issued winter variance

`src/farmbench/engine/manure-storage.ts#applyFinishedCompost` line 847 uses the legacy calendar predicate `isWithinProvisionalWinterManureBan(clock.day)` and applies a flat `efficacyFactor *= 0.5` plus a `manure_window` violation. The calibrated authority `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` and the persisted-variance check `#manureVarianceActive` have no live caller on this path — their only consumer is `src/farmbench/tools/registry/manure.ts:447-482` for ordinary `apply_manure`. `lat.md/environmental-systems.md#Manure storage and valorization` explicitly promises the variance exemption for compost, so documentation and source disagree.

**Fix:** in `applyFinishedCompost`, derive `animalUnitCapacity` via `manureStorageAnimalUnits(state)`, call `manureVarianceActive(state, clock.yearIndex)`, pass both (plus any state-derived snow/frozen inputs) to `manureWinterSpreadAssessment`, and gate the cut/violation on `assessment.prohibited`. Keep the function's signature free of a caller variance boolean.

## MEDIUM-2 — Published daily generation is not the Night settlement input

`src/farmbench/engine/manure-storage.ts#dailyManureKg` (per-head calibrated sum) is surfaced as `dailyGenerationKg` in `registry/manure-storage.ts:78`, but `advanceManureStorageNight` lines 451-456 fill from `manureReconciliation(state).fillKg` (herd-pool delta clamped at zero). `dailyManureKg` only feeds `daysToFull` and the status row. An agent planning against the headline number will mispredict fill whenever the herd pool was already drawn down by field application.

**Fix:** make the status's primary `fillKg` the reconciliation value (already published as `nightFillKg`) and label `dailyManureKg` strictly as `calibratedPerHeadEstimate`, or have `daysToFull`/status both call the reconciliation authority.

## MEDIUM-3 — Winter weather does not reach winter spread gating

`manureWinterSpreadAssessment` accepts `snowCoverCm` and `groundFrozen`, and `lat.md/weather.md#Daily weather` says frozen/wet days gate spreading. Its live caller (`registry/manure.ts:461-470`) supplies AU and day but no weather-derived snow/frozen state; `applyFinishedCompost` uses only a day range. The calibrated bands therefore run on calendar day, not on generated weather.

**Fix:** derive snow/frozen inputs from `dailyWeather(seed, clock.day)` (temperature below freezing, precipitation as snowfall) at the `apply_manure`/`applyFinishedCompost` call sites, and pass them into the assessment.

## LOW-4 — Status hides numeric fill fraction and freeboard behind alert prose

`registry/manure-storage.ts#status` publishes `capacityKg`/`levelKg`/`daysToFull` but encodes fill fraction and freeboard only in `manureAlerts` messages/ids (`manure-storage.ts:935-960`). An agent must parse alert strings to rank facilities.

**Fix:** add `fillFraction` and `freeboardPct` numeric fields to each facility row in the `status` response.
