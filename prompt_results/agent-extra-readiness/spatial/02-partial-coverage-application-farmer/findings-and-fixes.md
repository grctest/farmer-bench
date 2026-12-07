# Findings and fixes

Ranked by severity. Every finding cites a source chain; no runtime probe was run.

## High

### P2-H1: Setback buffers are never enforced on a partial pass
- Severity: High
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#bufferMaskBlocked` (`:989-996`), `#applySprayToZones` (`:812-926`), `crop-zone-commit.ts#applyZoneDECommit` (`:730-739`), `manure-application.ts#manureSetbackCheck` (`:646-701`).
- Why: `bufferMaskBlocked` has no caller anywhere in `src/farmbench`. `ZoneSprayInput` has no sensitive-receptor distance, and the zone commit passes no distance to `applyManureToZones` except from `effectData`. Manure breach only halves efficacy; it does not stop spreading. So a partial pass spreads material inside a setback.
- Exact fix: add `distanceToSensitiveM` to `ZoneSprayInput`; in `applyZoneDECommit` read the field/zone setback, compute `bufferMaskBlocked(distance, labelBufferM)` per target zone, and skip or shrink deposit for blocked zones. For manure, treat `setback.breach` as a hard exclusion of blocked cells (efficacy 0) unless an operator override is recorded, and surface the breach code in the tool result.
- Positive regression: a pass targeting a zone inside the water setback must leave that zone's soil N/P/K and organic matter unchanged and return a `setback_blocked` code.
- Negative regression: a pass outside the buffer must deposit exactly as today.

### P2-H2: Zone deposits settle in `zoneSoils`, but grid `qDay` (the harvest/NAV quality multiplier) reads separate rasters
- Severity: High
- Evidence class: source-verified
- File/symbol: `crop-zone-commit.ts#writeZonePlots` (`:871-886`), `spatial/grid-tick.ts#allocSoilsForField` (`:335-346`), `#updateDirtyChunks` (`:738-763`), `realism/zone-nav.ts:54`.
- Why: The partial application updates `zoneSoils`; the grid world was seeded once from `field.soil` and never re-reads `zoneSoils`. Consequently a half-field pass is invisible to the per-cell burn and to the quality factor that scales harvest yield and zone NAV.
- Exact fix: add a Night `syncZoneSoilsToGrid` (see P1-H1) and call it after zone commits, marking the zone strips dirty.
- Positive regression: after a half-field 2x pass, the worked zone's `qDayByZone` must drop relative to the untreated zone.
- Negative regression: a no-application run must keep the identical grid checksum.

## Medium

### P2-M1: Weather and drift do not condition the zone application
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#sprayDriftTransport` (`:601`), `#applySprayToZones` (`:827-835`), `crop-zone-commit.ts:730-739`.
- Why: `sprayDriftTransport` is built only when `windMs` is supplied, and the zone commit supplies none. Hail never reaches the zone path. The agent's spray outcome is weather-independent.
- Exact fix: thread `local.windMs`, `windDirectionDeg` and hail into the zone spray call from the scheduler's resolved weather, and apply `driftLossFactor` and a hail physical-quality debit per zone.
- Positive regression: a high-wind day must reduce deposit and record a drift warning for the same order.
- Negative regression: a calm day must reproduce today's deposit exactly.

### P2-M2: Pest spillover ignores wind and shared equipment
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `crop-zone-commit.ts#applySpilloverProducer` (`:980-1022`), `spatial-nutrients-spray-health.ts#spreadPestZoneToZone` (`:1228-1247`).
- Why: `windAlignment01` is hard-coded to 0.5 and `sharedEquipment` is never passed. The kernel supports both, but the live producer cannot use them, so pest movement is directionless.
- Exact fix: pass the day's wind alignment and `sharedEquipment: true` when the same machine worked both zones.
- Positive regression: strong downwind alignment must raise spillover into the downwind zone.
- Negative regression: zero pressure must leave all zones unchanged.

### P2-M3: REI stamp ignores the year index
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#applySprayToZones` (`:866-869`, `:912-914`).
- Why: `reiUntilTickFromHours(input.day * 4, 12)` uses the day-of-year only. Across a year boundary the computed tick can be smaller than the current tick, so the REI gate can be considered expired while it is still active.
- Exact fix: compute the tick from `state.clock.ticks` (or `yearIndex * TICKS_PER_CROP_YEAR + day * 4`) and pass it in; do not derive it from `day` alone.
- Positive regression: a spray on day 364 with a 12 h REI must still block a harvest on day 1 of the next year.
- Negative regression: same-year behaviour unchanged.

## Low

### P2-L1: `zoneLabelCheck` has no caller
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#zoneLabelCheck` (`:931-986`).
- Why: A published label-check helper that nothing uses; the tool-side `sprayLegalContextWithBuffer` is the live path instead.
- Exact fix: delete it or route the tool-side check through it so one label policy exists.
- Positive regression: tool-side label rejection matches the helper.
- Negative regression: no change to accepted passes.

### P2-L2: Manure application log rate divides by full target acres after mass is capped
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#applyManureToZones` (`:1029`, `:1101`).
- Why: `effectiveKg` is scaled by `workedFraction`, but the logged `ratePerAcre` divides by `input.targetAcres` (the full area), understating the applied concentration for a partial pass.
- Exact fix: divide by `targetAcres * min(1, workedFraction)` (or log the raw mass and fraction).
- Positive regression: a 50% worked pass logs twice the per-acre rate.
- Negative regression: full-coverage logs unchanged.
