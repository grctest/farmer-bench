# Findings and fixes — cell-weather farmer

**Verdict: READY-WITH-GAPS.** The live per-cell weather path is real, seeded, deterministic by
construction and priced into water, thermal/GDD, hail/physical quality and harvest yield/value.
The remaining defects are an agent-facing observability gap, an unused bypass inside the live
helper, a dead-ended raster GDD layer, and several provisional fidelity simplifications.

**Counts:** Medium 3 · Low 6 · High/Critical 0.

Every finding below cites a **file/symbol pair with its live-caller chain** (the caller is
named). No fixed-seed dispatcher/script probe was run per the operator constraint; runtime
behaviour was **not re-probed**. All evidence is **source-verified** in this checkout.

---

## M1 [Medium] — Per-cell weather outcomes are not agent-readable during play

- **Where:** `src/farmbench/tools/registry/grid.ts#liveGridSummary` (:96-120) reads `qDayByZone`
  from `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` (:329-333). Writer chain:
  `applyGridTickToState` (:1570) → night branch pushes populated `qDayByZone`/`nutrientQByZone`
  into `lastStats` (:1859-1860, values at :1741-1754); the next morning branch overwrites
  `lastStats` with `qDayByZone: {}` / `nutrientQByZone: {}` (:1836-1849). Night has zero agent
  rounds (`lat.md/simulation.md#Phase clock`).
- **Why:** `get_grid_status` is exposed and reachable (`grid.ts#gridToolEntries:134-144`,
  registered at `tools/registry.ts:51,135`; context from
  `runner/dispatcher.ts#createSession:431,1546-1547`), but in every interactive phase it reports
  an empty per-cell quality map. `nutrientQByZone` (produced at `grid-tick.ts:1483-1487`) is
  never in the tool response, and `engine/observe.ts#buildObservation` has no `gridQuality`
  projection. The settled seam `state.gridQuality.fields[fieldId].qDayByZone`
  (`grid-tick.ts:1733-1740`) is settlement-only, with no read.
- **Agent impact:** the farmer can see the cash/NAV consequence but not the per-cell cause; no
  tool or observation exposes the deltas or their zone quality outcomes.
- **Fix:** in `tools/registry/grid.ts#liveGridSummary`, source `qDayByZone` and add
  `nutrientQByZone` from `state.gridQuality?.fields[field.id]` and `entry.lastDayClose`
  (channels, `gddWeight`, `zeroGdd`, `precipMm`, `etMm`, ≤3 sampled cells), labelled
  `basis: 'settled'`; mirror the block in `engine/observe.ts#buildObservation` /
  `get_field_status` (`tools/registry/observability.ts`). Do not feed `GridFieldStats` to scoring
  (it is explicitly diagnostic at `grid-tick.ts:199,270-273`).
- **Evidence:** source-verified; caller chain above.

## M2 [Medium] — `cellWeatherInputs`'s `standard` override discards the per-cell delta

- **Where:** `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs` (:321-344),
  optional 5th argument `standard?: StandardCellWeather` (:332-338) returns standard
  precip/temp verbatim and ignores `delta`. Live caller:
  `grid-tick.ts#updateDirtyChunks:1017-1022` passes only four arguments (delta path).
- **Why:** a published seam inside the *live* helper can silently bypass the entire per-cell
  weather contract; unlike `standardCellWeatherFor` it has no separate name to reveal intent.
- **Fix:** remove the parameter, or rename it to `standardCellWeatherInputs` and throw under
  `realism_v1` when a caller tries to use it on the settlement path. Keep the four-argument
  live call unchanged.
- **Evidence:** source-verified; caller chain `applyGridTickToState` → `runCellKernels` →
  `updateDirtyChunks:1017` → `cellWeatherInputs`.

## M3 [Medium] — Per-cell GDD raster never advances crop development

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks` writes
  `layers.gddAccum[cellIndex] += gddTick` (:1130-1133); its only readers are the opt-in
  `src/farmbench/engine/spatial/reserved-kernels.ts#advanceReservedKernels` (:33,63,155) and the
  live-checksum diagnostic. `src/farmbench/engine/agronomy.ts` has no `gddAccum`/`qDay` reference
  (grep: no matches). The harvest effect is exclusively through `qDay` →
  `grid-tick.ts#gridQualityFactorFor:274-287` → `crop-completion-harvest.ts#applyHarvestCompletion:658`.
- **Why:** the docs describe per-cell GDD as a live thermal accumulator, but the stand/zone GDD
  cadence is scalar; per-cell thermal truth reaches yield only as a multiplicative `qDay`
  haircut at settlement, never as stage progression.
- **Fix:** either feed the zone mean of `gddAccum` into the agronomy/zone GDD step through the
  rollup cache (`spatial/parallel/rollup-cache.ts#cachedZoneMean`), or amend
  `lat.md/spatial-internals.md#Cell kernels` to state the raster GDD is advisory and the
  settlement effect is `qDay` only.
- **Evidence:** source-verified, including negative grep evidence.

## L1 [Low] — Live hail probability collapsed to 0/1

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts#applyGridTickToState:1675` computes
  `isEventActive(...)`; `updateDirtyChunks:940-944` calls
  `weather-field.ts#hailSwathForDay(seed, fieldId, day, input.hailActive ? 1 : 0, ...)`.
- **Why:** `hailSwathForDay`'s `roll >= hailProbability` guard (`weather-field.ts:159-162`) is
  inert at 1/0, so the seeded/catalog hail probability never shapes the swath; geometry only
  varies when a hail event is already active.
- **Fix:** thread the field's actual seeded/catalog hail probability into `updateDirtyChunks`
  (or derive it inside `hailSwathForDay` from the event system) and keep `hailActive` only as
  the dirty-mask trigger at `grid-tick.ts:1813-1815`.
- **Evidence:** source-verified; caller chain above.

## L2 [Low] — Hail swath is a full-height column band

- **Where:** `src/farmbench/engine/spatial/weather-field.ts#cellDelta:246-247,282-283` derives
  `columnFraction` from `col` only and computes swath distance solely from it;
  `hailSwathForDay:173-181` uses wind direction only to rotate the band *centre*.
  Live caller: `grid-tick.ts#updateDirtyChunks:1002` → `cellDelta` → `grid-tick.ts:1156-1158`.
- **Why:** no along-row extent; every row of a swath column receives identical hail, unlike the
  docs' bounded ±10,000 m along-storm extent (`lat.md/weather.md#Field weather`).
- **Fix:** add a row/along-axis extent to `SwathGeometry` and compute a 2-D rotated-rectangle
  distance from both `columnFraction` and a row fraction in `cellDelta`; gate the change so
  default-path hashes stay stable unless explicitly enabled.
- **Evidence:** source-verified; no runtime probe.

## L3 [Low] — Temperature delta shifts level, never diurnal range

- **Where:** `src/farmbench/engine/spatial/weather-field.ts#cellWeatherInputs:341-342` applies
  the same `tempDeltaC` to `tMinC` and `tMaxC`; caller `grid-tick.ts#updateDirtyChunks:1017`,
  downstream `thermalQuality` (:1058-1065) and `gddTick` (:1120-1126).
- **Why:** microclimate cannot widen/narrow the daily temperature range; heat and frost gates
  only translate together.
- **Fix:** add separate `tMinDeltaC`/`tMaxDeltaC` (or a range factor) to `CellWeatherDelta` and
  consume them in `cellWeatherInputs`, defaulting to the current additive behaviour.
- **Evidence:** source-verified.

## L4 [Low] — `driftExposure01` is one-sided and reaches no spray outcome

- **Where:** produced by `weather-field.ts#cellDelta:309-313`; its only consumers are
  `grid-tick.ts#updateDirtyChunks:1149` and `:1187` as
  `driftRetention: 1 - delta.driftExposure01` for `kernels.ts#sprayDepositCell:206-213`.
  `spatial-nutrients-spray-health.ts#sprayDriftTransport:638-639` returns
  `downwindDepositLPerAcre`, but its grid-tick caller at `:531-539` uses only `driftLossFactor`.
  The priced spray seam `weather.ts#driftDepositionFactor` (:1650) is called by
  `crop-operations.ts:1049`, `bees.ts:250`, `crop-interventions.ts:294`, `observe-views.ts:830` —
  none reads `driftExposure01`.
- **Why:** lost deposit is never credited downwind and no spray complaint/efficacy verdict is
  priced from the per-cell field; it only haircuts same-cell physical quality. It is therefore
  not "consumerless" (the prior claim is too strong), but it is functionally one-sided.
- **Fix:** carry `downwindDepositLPerAcre` into the downwind cells in
  `grid-tick.ts#applyZoneCommitDeltas` (or the neighbouring field's raster), and add a
  `driftExposure01` input to `crop-interventions.ts#applySprayDriftComplaints` if per-cell drift
  should price complaints; keep the same-cell retention as the default.
- **Evidence:** source-verified; caller chains above.

## L5 [Low] — `standardCellWeatherFor` is an unwired published helper

- **Where:** `src/farmbench/engine/spatial/weather-field.ts#standardCellWeatherFor:372-468`.
  No production caller in `src/farmbench/**`; its own doc comment and
  `src/farmbench/validity/authority-map.ts:112-117` classify it "advisory, exercised only by
  tests" and point to `cellWeatherInputs` as the live path.
- **Why:** the prompt requires recording published helpers with no live caller; this one is
  honestly classified but still a dead public surface.
- **Fix:** either give it a real tool/query caller (e.g. a read-only advisory baseline in
  `tools/registry/grid.ts`) or remove it from the public surface; keep the authority-map entry
  accurate either way.
- **Evidence:** source-verified (whole-tree grep).

## L6 [Low] — Doc/source drift on `sprayDepositCell`

- **Where:** `lat.md/spatial-internals.md#Cell kernels` says `kernels.ts#sprayDepositCell` is
  "advisory-only — no live engine system calls it." Actual live caller:
  `src/farmbench/engine/spatial/grid-tick.ts#updateDirtyChunks:1146` (default path) and `:1187`
  (reserved path), writing `layers.sprayDeposit` (:1151) and `layers.damage01` (:1155), which
  feed the `physical` quality channel (:1156-1164).
- **Why:** the published authority text misclassifies a wired helper as dead, which can mislead
  an agent or reviewer reasoning about where spray damage is priced.
- **Fix:** update that `lat.md` sentence to name `grid-tick.ts#updateDirtyChunks` as the live
  caller and the `physical` channel as the consumer. No code change required.
- **Evidence:** source-verified; doc cited from `lat.md/spatial-internals.md`.

---

## Resolved since prior audit

The prior report in this folder (historical lead only) listed F1–F6. Re-verification against
current source:

- **F2 (partially resolved):** the prior claim "no tool/observation reader; only
  `GRID_LOD_DOWNGRADE` reaches the briefing" is no longer fully true. `get_grid_status` now
  exists (`tools/registry/grid.ts#gridToolEntries:134-144`, registered at `tools/registry.ts:135`)
  and publishes `lod.qDayByZone`, moisture, checksums and LOD telemetry, with the dispatcher
  supplying `gridWorld`/`seed`/`rollupCache` (`runner/dispatcher.ts:1546-1547`). **However**, the
  values come from `lastGridTickStats()`, which is empty during M/A/E (see M1), and
  `nutrientQByZone` is still absent. Re-recorded as M1 with exact fix.
- **F1 → M2:** still present (`cellWeatherInputs`'s `standard` override at :321-338).
- **F3 → L1:** still present (`input.hailActive ? 1 : 0` at `grid-tick.ts:944`).
- **F4 → L2:** still present (column-only swath distance at `weather-field.ts:282-283`).
- **F5 → L3:** still present (same `tempDeltaC` on tMin/tMax at :341-342).
- **F6 → L4:** still present (`driftExposure01` only at `grid-tick.ts:1149,1187`; downwind
  deposit discarded at `:531-539`). Refined: it is not "consumerless"; it has two consumers,
  both one-sided.
- **New this audit:** M3 (per-cell GDD dead-end), L5 (unwired `standardCellWeatherFor`), L6
  (stale doc on `sprayDepositCell`), and the sharper M1 timing finding.

## Verified working (source-verified)

- `cellDelta` is pure and seed/day/chunk/cell-addressed (`weather-field.ts#cellDelta:200-314`;
  stateless `core/rng.ts#uniform`; `grid.ts#cellRngIndex`/`chunkPhase`). No runtime probe run.
- `updateDirtyChunks` calls `cellDelta` inline on dirty chunks and writes values into
  `moistureMm` (:1051), `gddAccum` (:1131), `runningDayQ`/tick weights (:1200-1216) and physical
  quality (:1156-1158).
- Temp delta feeds GDD/thermal quality (:1058-1065, :1120-1126, :1159-1167) and the swath debits
  physical quality (:1157); Night closes `qDay` (:1433-1438).
- `state.gridQuality` is written (:1733-1740) and consumed by `gridQualityFactorFor` (:274-287)
  at harvest (`crop-completion-harvest.ts:658`, `crop-completion.ts:1429`).
- `GRID_LOD_DOWNGRADE` notice is emitted (`grid-tick.ts:1614-1629`) and `get_grid_status` is
  exposed and reachable in all phases (`grid.ts#gridToolEntries`, `tools/registry.ts:135`).
- Advisory boundaries are honest: `GridFieldStats` diagnostic-only, `standardCellWeatherFor`
  classified advisory in `authority-map.ts`.

## Runtime-probe note

A fixed-seed `--seed 1` dispatcher/script probe was explicitly skipped per the operator's
constraint; runtime behaviour was not re-probed. Determinism and effects above are derived
strictly from current file/symbol evidence and live-caller chains.
