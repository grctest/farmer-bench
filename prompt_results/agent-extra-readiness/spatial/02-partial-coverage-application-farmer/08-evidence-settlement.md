# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that the
partial-coverage guarantee holds, or is the mechanic cosmetic?

**Docs read:** `lat.md/simulation.md#Phase clock`, `#Tick ordering`, `#Farm state and
invariants`, `lat.md/scheduler.md#Coverage encoding and zone commits`,
`lat.md/design-decisions.md#Evidence over claims`, `lat.md/spatial-realism.md#Grid truth`.

## What settles (source-verified)

- **Four-phase clock bounds the commit.** `engine/clock.ts#PHASE_WINDOWS` (morning/afternoon/
  evening interactive, night non-interactive) and `runner/dispatcher.ts#invokeToolCore` enforce
  phase/budget gates; `facade.ts#endPhase` runs `tick.ts#runTick` and validates on night close
  (`lat.md/simulation.md#Phase clock`, `#Tick ordering`).
- **Zone effects commit idempotently.** `work-orders.ts#commitZone` (`:1380–1389`) stamps a
  commit bit and is a strict no-op on replay; `crop-zone-commit.ts#applyZoneDECommit` fires once
  per newly completed zone from `scheduler/index.ts:1140–1177` and skips legacy whole-field
  settlement on zoned fields (`:2674–2679`), so a replayed pass cannot double-apply nutrients
  or burn.
- **Real state is mutated, not just noticed.**
  - `field.zoneSoils[zoneId]` gains/loses N/P/K and pH/OM (`crop-zone-commit.ts:1635–1660`).
  - `zone.sprayDamage`, `zone.weedSeedbank`, `zone.resistanceByMoa` and PHI stamps are written
    (`:869–884`, `:1616–1628`, `:1467–1492`).
  - `zone.pestLevel`/`diseaseLevel` are updated by `applySpilloverProducer` (`:1744–1787`).
  - `zoneApplicationLogs[workOrderId:zoneId]` persists product, kind, rate, `workedFraction`,
    wind/drift metadata and work order id (`:1641–1660`, `spatial-nutrients-spray-health.ts:206–225`).
  - Grid rasters receive the zone deltas and are re-marked dirty for the next tick
    (`grid-tick.ts#applyZoneCommitDeltas`, `:511–584,1699–1706,1821–1826`).
- **Settlement reaches scoring.** `grid-tick.ts#qDayRollup` (`:1482`) feeds closed quality into
  `gridQualityFactorFor` and NAV; `field-zones.ts#rollupZoneScalars` (`:289–295`) weights zone
  spray damage/pest into field stand truth; `agronomy.ts:1832` applies field `sprayDamage` as a
  yield factor. The mechanic is therefore not purely cosmetic.
- **Observation carries some of it.** `observe-views.ts` publishes `zoneWorkOrderSlice`
  (`:4861`) and `zoneBriefingAlerts` (`:5034–5040`), and `get_grid_status` exposes
  `lod.qDayByZone` and a live checksum (`tools/registry/grid.ts:105–132`).

## What limits the evidence

- **The central guarantee is not fully observable to the agent.** Stage 3 shows the
  partial-rate cap is inert on live paths; stage 2 shows the worked mask never reaches the
  appliers; stage 4 shows setbacks are advisory. A `--seed 1` run will therefore *not* show
  "2× half-field capped to 1×" or "buffer cells excluded" in settled state, even though the
  docs promise both.
- **Per-zone nutrient/burn truth is not published.** `get_zone_detail` omits `zoneSoils`
  N/P/K and `sprayDamage` (`:1336–1371`); `get_soil_report` is soil-test history; the grid
  tool exposes moisture/qDay, not the per-zone N/P/K or spray-deposit layer. The agent can
  see zone *alerts* and `qDayByZone` but cannot directly reconcile "only the worked half gained
  N/P/K".
- **Committed tests prove the pure kernels, not the wired promise.**
  `tests/unit/engine/spatial-nutrients-spray-health.test.ts` exercises `bufferMaskBlocked`,
  thresholds and the appliers in isolation; `tests/unit/engine/spatial/grid-telemetry.test.ts:229`
  passes `workedFraction: 0.5` directly. These are committed-artifact leads only — they do not
  establish that the tool-driven work order ever supplies such a value (it does not).
- **Runtime behavior was not re-probed.** Per operator constraint, no fixed-seed dispatcher
  probe and no test command were run; all conclusions here rest on current source and the
  live-caller chains documented in `07-live-callers.md`.

## Fix

- Add an observation field (`zoneApplicationSummary`) that projects, per zone, the applied
  rate, effective worked fraction, N/P/K delta, `sprayDamage`, pest delta and any blocked
  buffer cells from `zoneApplicationLogs` + `zoneSoils`, so a text-only agent can verify the
  partial-coverage guarantee in one read.
- Add a post-settlement assertion (behind the existing summary-validation gate) that a
  partial pass's effective rate equals `coverageCappedRate(requestedRate, workedAreaFraction)`
  and that no application lands on a `bufferMaskBlocked` zone; route deviations to validity
  evidence rather than silently succeeding.
- Once a fixed-seed probe is authorized, run it and record the observed N/P/K, burn and
  buffer results here; do not promote the committed tests above into runtime proof.

**Evidence:** source-verified; not-runtime-probed (see README).
