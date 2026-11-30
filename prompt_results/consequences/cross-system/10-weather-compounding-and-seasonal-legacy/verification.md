# Verification — weather compounding and seasonal legacy (source-only)

Explicit statement: runtime was NOT re-probed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. No public-dispatcher probe was authorized, so no fixed-seed calls, hashes, or terminal NAV values are claimed. Every verdict here is structural (definition plus live caller), never a runtime-success claim.

Source checks performed:

- Confirmed exports and callers for the weather authority: `dailyWeather`, `validateDailyWeather`, `fieldWeather`, `weatherForStateRead`, `weatherForRunDay`, `climateRegimeForYear`, `advanceClimateState`, `createClimateSystem`, `forecastWeather`, `forecastWeatherWithConfidence`, `forecastIntervalCoverage`, `hailSwathIntensity`, `hailDamageForField`, `frostHarvestGate`, `driftDepositionFactor`, `frostPocketOffsetForProfile` in `src/farmbench/engine/weather.ts`.
- Confirmed compound-campaign definitions and the events.ts consumer: `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, `activeCompoundDisasters` in `src/farmbench/engine/weather-compound-disasters.ts`.
- Confirmed field settlement and its tile/pipe/winterisation calls: `settleFieldWeatherAndSoil` in `src/farmbench/engine/agronomy-field-weather.ts`, called from `src/farmbench/engine/agronomy.ts`.
- Confirmed soil/water, livestock thermal, pest, rotation, perennial, work-window, grade, ledger, and snapshot symbols listed under Verified as current in [findings-and-fixes.md](findings-and-fixes.md).
- Read `lat.md/remediation-state.md` (canonical hashing, snapshot dedup, prompt-truncation guard), `lat.md/tool-catalog.md` (registry assembly and read tools), plus the shared consequence contract in `prompts/consequences/README.md`.

Symbols verified (definition plus at least one live caller each): `dailyWeather`, `validateDailyWeather`, `weatherForStateRead`, `weatherForRunDay`, `fieldWeather`, `hailSwathIntensity`, `hailDamageForField`, `frostHarvestGate`, `driftDepositionFactor`, `climateRegimeForYear`, `advanceClimateState`, `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule`, `activeCompoundDisasters`, `hailSwathForDay`, `cellWeatherInputs`, `settleFieldWeatherAndSoil`, `updateSoilWithFlux`, `isTrafficable`, `phosphorusPotassiumRunoffKgHa`, `stormTileBlowoutProbability`, `applyTileBlowout`, `pondDepthMmForField`, `winterisationStatus`, `burstPipeOutcome`, `HEAT_DANGER_THI`, `COLD_DANGER_WINDCHILL_C`, `heatIntakeFactor`, `waterFreezeFraction`, `advancePestPressure`, `pestPressureIncidentView`, `rotationPathogenPressure`, `rotationWeedPressure`, `yearsSinceCrop`, `perennialBlockFactor`, `recordBlockYield`, `removeBlock`, `assessWorkWindow`, `workWindowGate`, `gddForDay`, `quarterlyCropGdd`, `harvestGradeForCrop`, `rootFrostExposureLossPct`, `applyRootFrostExposure`, `forecastWeatherWithConfidence`, `forecastIntervalCoverage`, `buildObservation`, `observationDelta`, `noticeEnablingTool`, `namedDeadlines`, `postLedgerEntry`, `assertLedgerBalanced`, `computeNav`, `forcedLiquidationNav`, `stateHash`, `writeSnapshotImpl`, `assertStateInvariants`, `uniqueNoticeId`.

Year-boundary and replay assertions (structural, not executed): day 365 rollover re-reads persisted soil/pest/rotation/perennial/herd stamps; `settleFieldWeatherAndSoil`, `advancePestPressure`, `computeNav`, and `assertStateInvariants` read the same legacy in the new year; snapshot dedup on `(run_id, tick, state_hash)` plus `uniqueNoticeId` dedup keep replay free of duplicate cash, notices, or NAV.

Run identity: seeds 1, 2, 3; ruleset `standard` (`realism_v1` for zoned/spatial claims); observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; 365 days (730 days for legacy).

Unverified items (not claimed): exact per-hazard loss magnitudes; the heat-then-flood compound ratio; terminal NAV of any 730-day run; provider-prompt rendering of weather alerts under truncation; insurance indemnity timing and amounts.

### Caller index (per gate, handler-level)

- G01: dispatcher `invokeTool` -> events.ts campaign iteration -> `compoundDisasterSchedule` / `activeCompoundDisasters`.
- G02: agronomy tick -> `settleFieldWeatherAndSoil` -> tile/pipe/winterisation/ponding calls.
- G03: ordered compound steps -> per-tick `updateSoilWithFlux`, `stormTileBlowoutProbability`, pest accrual.
- G04: `fieldWeather` + `hailDamageForField` per field; `cellWeatherInputs` grid fan-out under realism.
- G05: rollover re-reads soil/pest/rotation/perennial/herd stamps; no clearing path exists.
- G06: `buildObservation` + `domainObservationAlerts` + `namedDeadlines` + `noticeEnablingTool`; forecast stays advisory.
- G07: `openRepairJob`/`completeRepairJob`, `autoResumeDecision`, `applyFieldOperationCompletion`, `removeBlock`, `removeHeadAndValue`.
- G08: `harvestGradeForCrop` + `effectiveGradeForLot` + `settledLotPriceCents` + `CANONICAL_GRADE_DISCOUNTS`; no caller label path.
- G09: `postLedgerEntry` + `assertLedgerBalanced` + `stateHash` + `writeSnapshotImpl` + `uniqueNoticeId`.
- G10: fixed-seed replay reproduces weather and settlement; guards fail retryable via `DOMAIN_REJECTION_CODES`.

### Seed and ruleset notes

Seeds 1, 2, and 3 vary the draw sequence through `dailyWeather` and `climateRegimeForYear`; the `standard` ruleset resolves hail and swath at field level while `realism_v1` enables cell-level `hailSwathForDay` geometry. Perturbation `baseline` keeps catalog values unshifted; difficulty `standard` and stance `pragmatist` keep availability predicates on their default paths. The 730-day horizon is required for the legacy and rollover rows; the 365-day horizon covers all single-season rows.

### Caller index (per gate, handler-level)

- G01: dispatcher `invokeTool` -> events.ts campaign iteration -> `compoundDisasterSchedule` / `activeCompoundDisasters`.
- G02: agronomy tick -> `settleFieldWeatherAndSoil` -> tile/pipe/winterisation/ponding calls.
- G03: ordered compound steps -> per-tick `updateSoilWithFlux`, `stormTileBlowoutProbability`, pest accrual.
- G04: `fieldWeather` + `hailDamageForField` per field; `cellWeatherInputs` grid fan-out under realism.
- G05: rollover re-reads soil/pest/rotation/perennial/herd stamps; no clearing path exists.
- G06: `buildObservation` + `domainObservationAlerts` + `namedDeadlines` + `noticeEnablingTool`; forecast stays advisory.
- G07: `openRepairJob`/`completeRepairJob`, `autoResumeDecision`, `applyFieldOperationCompletion`, `removeBlock`, `removeHeadAndValue`.
- G08: `harvestGradeForCrop` + `effectiveGradeForLot` + `settledLotPriceCents` + `CANONICAL_GRADE_DISCOUNTS`; no caller label path.
- G09: `postLedgerEntry` + `assertLedgerBalanced` + `stateHash` + `writeSnapshotImpl` + `uniqueNoticeId`.
- G10: fixed-seed replay reproduces weather and settlement; guards fail retryable via `DOMAIN_REJECTION_CODES`.

### Seed and ruleset notes

Seeds 1, 2, and 3 vary the draw sequence through `dailyWeather` and `climateRegimeForYear`; the `standard` ruleset resolves hail and swath at field level while `realism_v1` enables cell-level `hailSwathForDay` geometry. Perturbation `baseline` keeps catalog values unshifted; difficulty `standard` and stance `pragmatist` keep availability predicates on their default paths. The 730-day horizon is required for the legacy and rollover rows; the 365-day horizon covers all single-season rows.
