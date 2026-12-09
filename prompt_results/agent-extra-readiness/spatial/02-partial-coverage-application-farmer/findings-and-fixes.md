# Findings and fixes

Ranked by severity. Every finding cites a source chain; no runtime probe was run.

## High

### P2-H1: Setback buffers are never enforced on a partial pass
- Severity: High
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#bufferMaskBlocked` (`:989-996`), `#applySprayToZones` (`:812-926`), `crop-zone-commit.ts#applyZoneDECommit` (`:730-739`), `manure-application.ts#manureSetbackCheck` (`:646-701`).
- Re-verified: `bufferMaskBlocked` still has exactly one match in `src/farmbench` (its definition, `spatial-nutrients-spray-health.ts:989`); `manureSetbackCheck` returns `efficacyFactor: breach ? 0.5 : 1` (`manure-application.ts:690-701`); `ZoneSprayInput` still has no sensitive-receptor distance (`:793-809`) (source-verified).
- Why: `bufferMaskBlocked` has no caller anywhere in `src/farmbench`. `ZoneSprayInput` has no sensitive-receptor distance, and the zone commit passes no distance to `applyManureToZones` except from `effectData`. Manure breach only halves efficacy; it does not stop spreading. So a partial pass spreads material inside a setback.
- Exact fix: add `distanceToSensitiveM` to `ZoneSprayInput`; in `applyZoneDECommit` read the field/zone setback, compute `bufferMaskBlocked(distance, labelBufferM)` per target zone, and skip or shrink deposit for blocked zones. For manure, treat `setback.breach` as a hard exclusion of blocked cells (efficacy 0) unless an operator override is recorded, and surface the breach code in the tool result.
- Positive regression: a pass targeting a zone inside the water setback must leave that zone's soil N/P/K and organic matter unchanged and return a `setback_blocked` code.
- Negative regression: a pass outside the buffer must deposit exactly as today.

### P2-H2: Zone deposits settle in `zoneSoils`, but grid `qDay` (the harvest/NAV quality multiplier) reads separate rasters
- Severity: High
- Evidence class: source-verified
- File/symbol: `crop-zone-commit.ts#writeZonePlots` (`:871-886`), `spatial/grid-tick.ts#allocSoilsForField` (`:335-346`), `#updateDirtyChunks` (`:738-763`), `realism/zone-nav.ts:54`.
- Re-verified: `allocSoilsForField` seeds only from `field.soil` (`grid-tick.ts:335-346`); `ensureFieldGrid` returns the existing entry without re-seeding (`:445-453`); no file under `engine/spatial/` contains `zoneSoils`; `zoneCropValues` prices zones from `gridQuality.qDayByZone` (`realism/zone-nav.ts:54`) (source-verified).
- Why: The partial application updates `zoneSoils`; the grid world was seeded once from `field.soil` and never re-reads `zoneSoils`. Consequently a half-field pass is invisible to the per-cell burn and to the quality factor that scales harvest yield and zone NAV.
- Exact fix: add a Night `syncZoneSoilsToGrid` (see P1-H1) and call it after zone commits, marking the zone strips dirty.
- Positive regression: after a half-field 2x pass, the worked zone's `qDayByZone` must drop relative to the untreated zone.
- Negative regression: a no-application run must keep the identical grid checksum.

## Medium

### P2-M1: Weather and drift do not condition the zone application
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#sprayDriftTransport` (`:601`), `#applySprayToZones` (`:827-835`), `crop-zone-commit.ts:730-739`.
- Re-verified: `applySprayToZones` builds `driftTransport` only when `input.driftLossFactor === undefined && input.windMs !== undefined` (`spatial-nutrients-spray-health.ts:827-833`); the zone commit passes neither (`crop-zone-commit.ts:730-739`) (source-verified).
- Why: `sprayDriftTransport` is built only when `windMs` is supplied, and the zone commit supplies none. Hail never reaches the zone path. The agent's spray outcome is weather-independent.
- Exact fix: thread `local.windMs`, `windDirectionDeg` and hail into the zone spray call from the scheduler's resolved weather, and apply `driftLossFactor` and a hail physical-quality debit per zone.
- Positive regression: a high-wind day must reduce deposit and record a drift warning for the same order.
- Negative regression: a calm day must reproduce today's deposit exactly.

### P2-M2: Pest spillover ignores wind and shared equipment
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `crop-zone-commit.ts#applySpilloverProducer` (`:980-1022`), `spatial-nutrients-spray-health.ts#spreadPestZoneToZone` (`:1228-1247`).
- Re-verified: `windAlignment01: 0.5` is still hard-coded at `crop-zone-commit.ts:1002` and `:1011`; no `sharedEquipment` argument is passed (source-verified).
- Why: `windAlignment01` is hard-coded to 0.5 and `sharedEquipment` is never passed. The kernel supports both, but the live producer cannot use them, so pest movement is directionless.
- Exact fix: pass the day's wind alignment and `sharedEquipment: true` when the same machine worked both zones.
- Positive regression: strong downwind alignment must raise spillover into the downwind zone.
- Negative regression: zero pressure must leave all zones unchanged.

### P2-M3 (Medium, corrected): REI stamp ignores the year index - and the zone REI is never consumed
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#applySprayToZones` (`:866-869`, `:912-914`).
- Why: `reiUntilTickFromHours(input.day * 4, 12)` uses the day-of-year only. Across a year boundary the computed tick can be smaller than the current tick, so the REI gate can be considered expired while it is still active.
- Correction (enhancement pass): the arithmetic defect is real - `ticks` is an absolute counter from year zero (`clock.ts:82-97`, `:118-130`) and the whole-field path already uses `completedClock.ticks` (`crop-operations.ts:1045`) - but the material consequence is larger and different: the `zone.reiUntilTick` written here (`:881`) has no reader anywhere in `src/farmbench`. The dispatch gate reads only `targetField.rei.untilTick` (`tools/registry-work-order-activation.ts:748-749`), and the zoned spray path never writes `field.rei` (only `crop-operations.ts:1077-1078` does). So in every year the zoned REI never blocks entry, and after year 0 the stamp is also stale by `yearIndex * 1460` ticks.
- Exact fix: compute the tick from `state.clock.ticks` (or `yearIndex * TICKS_PER_CROP_YEAR + day * 4`) and pass it in; do not derive it from `day` alone.
- Improved fix: thread `completedClock.ticks` into `applySprayToZones` (the function already receives `yearIndex`/`day`), and either promote the zone REI to the field-level `rei` block or make `reiEntryBlocked` zone-aware so a zone-scoped entry check reads `zone.reiUntilTick`.
- Positive regression: a spray on day 364 with a 12 h REI must still block a harvest on day 1 of the next year.
- Negative regression: same-year behaviour unchanged.

## Low

### P2-L1: `zoneLabelCheck` has no caller
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#zoneLabelCheck` (`:931-986`).
- Re-verified: the only other `zoneLabelCheck` mentions are comments in `tools/work-order-label-checks.ts:273,353`; no call site exists (source-verified).
- Why: A published label-check helper that nothing uses; the tool-side `sprayLegalContextWithBuffer` is the live path instead.
- Exact fix: delete it or route the tool-side check through it so one label policy exists.
- Positive regression: tool-side label rejection matches the helper.
- Negative regression: no change to accepted passes.

### P2-L2: Manure application log rate divides by full target acres after mass is capped
- Severity: Low
- Evidence class: source-verified
- File/symbol: `spatial-nutrients-spray-health.ts#applyManureToZones` (`:1029`, `:1101`).
- Re-verified: `effectiveKg = coverageCappedRate(input.manureKg, input.workedFraction)` (`:1029`) and the log divides by `input.targetAcres` (`:1101`) (source-verified).
- Why: `effectiveKg` is scaled by `workedFraction`, but the logged `ratePerAcre` divides by `input.targetAcres` (the full area), understating the applied concentration for a partial pass.
- Exact fix: divide by `targetAcres * min(1, workedFraction)` (or log the raw mass and fraction).
- Improved fix: guard the zero case - `workedFraction` may be 0 (`coverageCappedRate` accepts it), so use `targetAcres * Math.max(1e-9, Math.min(1, workedFraction ?? 1))` or, better, log both `manureKg` and `workedFraction` and let the reader derive the concentration. Note the deposit kernel applies `effectiveKg` over all target acres, so this is a reporting defect, not a soil-truth defect.
- Positive regression: a 50% worked pass logs twice the per-acre rate.
- Negative regression: full-coverage logs unchanged.

## New findings (enhancement pass)

### NEW-01: The partial-pass rate cap is inert on every live fertilize/spray/lime commit
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `crop-zone-commit.ts#zoneWorkedFraction` (`:95-102`), `:676-688`, `:697-708`, `:725-739`; `scheduler/work-orders.ts#newlyCompletedZones` (`:1328-1338`), `#commitZone` (`:1345-1357`); `spatial-nutrients-spray-health.ts#coverageCappedRate` (`:492-508`).
- Why: `zoneWorkedFraction` returns `zoneProgress[zoneId]/100`, but zone commits fire only for a zone that just reached 100% (`newlyCompletedZones` filters on `isZoneComplete(next)`, and `commitZone` throws for an incomplete zone). The cap therefore always receives 1 and `coverageCappedRate` returns the caller's rate unchanged. On the unzoned fan-out (`scheduler/index.ts:2463-2475`) `order.zones` is undefined and `zoneProgress` is absent, so the fraction is undefined and no cap applies at all. The documented guarantee that "a 2x rate over half a field cannot deposit double concentration on the covered half" (`lat.md/spatial-internals.md:67`) therefore does not hold at the live call sites; only the pen-manure path, which can pass `effectData.workedFraction` (`crop-zone-commit.ts:641-643`), supplies a real fraction.
- Exact fix: pass an order-level worked fraction (`doneAcresOf(order) / order.acres`, or `spatial/coverage.ts#workedFraction` of the order mask) into the E kernels instead of per-zone progress, while keeping per-zone targeting so untouched zones stay clean. Apply the same capped rate to `consumeFertilizer`/`consumeSpray` so inventory and deposit agree.
- Positive regression: a half-field order at 2x rate must deposit 1x per covered acre and consume the same product as a whole-field 1x order.
- Negative regression: a whole-field order at 1x must be bit-identical to today (fraction 1).

### NEW-02: Pest spillover runs once per zone commit with a per-call cap, so one tick can saturate a field
- Severity: Medium
- Evidence class: source-verified (arithmetic)
- File/symbol: `crop-zone-commit.ts#applySpilloverProducer` (`:980-1022`), `spatial-nutrients-spray-health.ts#spreadPestZoneToZone` (`:1228-1247`), `#INTER_ZONE_SPILLOVER_CAP` (`:106`).
- Why: The kernel's cap bounds `hazard` at 0.05, but the increment is `hazard * draw * 10` admitted while `draw <= hazard * 10`, so one pair can add up to `100 * hazard^2` = 0.25 at hazard 0.05 - five times the cap. `applySpilloverProducer` is called at the end of every zone commit (`:578, 589, 664, 690, 717, 779, 813`) over all ordered zone pairs, and its draws are keyed only by `(seed, field, year, day)` with no tick or call index (`:991`), so a multi-zone completion repeats the same draws 10+ times in one tick and drives any zone with one infected neighbour to 1.0. The comment at `:1240` ("keeps Night ticks from compounding chaotically") does not hold.
- Exact fix: make the cap bound the increment (`Math.min(INTER_ZONE_SPILLOVER_CAP, hazard) * draw`), run the producer once per field per tick (hoist it out of the per-zone loop), and include the tick or call index in the draw key.
- Positive regression: one infected zone in a 10-zone field raises a neighbour by at most 0.05 per tick.
- Negative regression: zero pressure leaves every zone unchanged.

## Enhancement pass summary

| Disposition | Findings |
| --- | --- |
| Confirmed | P2-H1, P2-H2, P2-M1, P2-M2, P2-L1, P2-L2 |
| Corrected | P2-M3 (scope corrected; severity unchanged) |
| Invalidated | none |
| Superseded | none |
| Needs-runtime | none |
| New | NEW-01, NEW-02 |

Fix assessments: P2-H1 valid as written (add the pen-spread warning surface - `applyPenManureZoneSpread` returns the plan but `applyZoneDECommit` drops its warnings, `crop-zone-commit.ts:105-131`; the direct manure tool already returns `setbackBreach`, `tools/registry/manure.ts:667`). P2-H2 valid but incomplete: the sync must be one-way (field/zone soil -> grid) and must not double-apply with P4-M3's nutrient write-back. P2-M1 valid. P2-M2 needs improvement: the producer has no machine identity, so derive `sharedEquipment` from the order's machine binding. P2-M3 improved (see above). P2-L1 valid. P2-L2 improved (zero-fraction guard).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONE-NAV` - Zone yield potential applied once to NAV. Source: `engine/realism/zone-nav.ts; engine/scoring.ts`. Test: `tests/unit/engine/enh-zone-nav.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
