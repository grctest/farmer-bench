# 01 — Orientation

Can an AI farmer see colony water reserve, the forage-dearth floor, and the
next enabling water action without guessing? Evidence: `source-verified` and
`runtime-probed` (`probes/probe-orientation.seed1.ts/.out`).

## Design intent

`lat.md/livestock.md#Apiary` says colonies are tracked by
`src/farmbench/engine/bees.ts#createApiarySystem` and observed through
`ApiaryObservation` / `get_apiary_quality`; `lat.md/weather.md#Daily weather`
defines drought and heat as the shared weather authority. `lat.md/
enterprise-economics.md#Apiary quality` defines the honey grade and value
surface. The lens expects the readout to name the reserve, the dearth risk and
the next action.

## What works

- **`get_observation` publishes the whole water surface** (per colony:
  `waterL`, `waterStressed`, `waterCapacityL`, `waterDrawLPerDay`,
  `waterCoverDays`, `waterHaulCostCents`) from
  `src/farmbench/engine/observe-views.ts#apiaryObservationView` and the
  `ApiaryObservation` declaration in `src/farmbench/engine/observe.ts`.
  Fresh colony probe: `waterL 4`, `waterStressed false`, capacity `300`,
  draw `4 L/day`, cover `1.0` day, refill `592¢`.
- **`waterStressed` flips and names the enabling tool.** After 4 ticks the
  probe reads `waterL 0`, `waterStressed true`, and colony-level
  `enablingTool: "manage_bees action=water"` (observe-views.ts, the
  `...(water.waterStressed ? { enablingTool: ... } : {})` block).
- **The dearth floor is observable** in `get_observation.forageGates.bloom`
  (`0.3` = `src/farmbench/engine/apiary-quality.ts#FORAGE_DEARTH_FLOOR` when
  `apiaryBloomActive(day)` is false) and in `inBloom` / `nectarWindow`.
- **`get_apiary_quality` publishes** `waterL`, `waterStressed`,
  `forageDearthTicks`, `droughtSeverity`, `forageIndex` and the honey grade
  (it does not publish `forageGates`; `manage_bees action=inspect` does).
- **`manage_bees action=inspect`** returns the full
  `apiaryObservationProjection` including `forageDearth` and
  `forageDearthTicks`.

## What is broken or missing for an AI agent

| Id | Severity | Finding |
|---|---|---|
| M-02 | Medium | `forageIndex` in the readouts ignores drought desiccation while `forageGates.drought` and settlement apply it. On day 230 under a medium drought (severity 0.7) the probe reads `forageIndex 0.904` next to `forageGates.drought 0.125` (gates product ≈ 0.113); the tick uses `settlementForageIndex` with `droughtActive: true` at `src/farmbench/engine/bees.ts:1387`, so the published index overstates settlement by ~8×. |
| M-04 | Medium | `get_apiary_quality` sets `enablingTool` only to `manage_bees action=split` when the split gate is ready (`src/farmbench/tools/registry/foundation.ts:946`); a water-stressed colony returns `enablingTool: null`, so the dedicated apiary tool does not tell the agent to water. `get_observation` does. |
| L-01 | Low | `manage_bees action=inspect` always reports `forageGates.bloom = 1` because `apiaryObservationProjection` passes `blooming: true` (`src/farmbench/engine/apiary-quality.ts:1416`); the 0.3 dearth floor never appears there (it does in `get_observation`). |
| L-02 | Low | A freshly established colony has `colony.waterL === undefined` in state while the readout reports `4` (`COLONY_WATER_DEFAULT_L`); the persisted field only appears after the first tick. |
| L-03 | Low | `forageDearth` is a persisted tick counter, not a live predicate: after jumping the clock into a drought without running a tick the probe reads `forageDearth false`, `forageDearthTicks 0` even though `droughtSeverity` is 0.7. |

## Fixes (exact symbols)

- **M-02** — pass `droughtActive: true` alongside `droughtSeverity` at
  `src/farmbench/engine/apiary-quality.ts` (`apiaryObservationProjection`,
  lines 1407–1422) and `src/farmbench/engine/observe-views.ts` (apiary block,
  line 6797). Alternatively make `settlementForageIndex` apply
  `droughtSeverity` whenever it is > 0 and drop the boolean flag.
- **M-04** — in `apiaryQuality` (`src/farmbench/tools/registry/foundation.ts`
  ~946) publish
  `enablingTool: water.waterStressed ? 'manage_bees action=water' : gate.ready && splitReference.ok ? 'manage_bees action=split' : null`.
- **L-01** — in `apiaryObservationProjection`, build `forageGates` with
  `blooming: bloomActive` instead of the hard-coded `true` (the index itself
  already excludes bloom by design).
- **L-02** — seed `waterL: COLONY_WATER_DEFAULT_L` on the colony created by
  `manage_bees action=establish` so persisted state and readout agree.
- **L-03** — either document that dearth flags reflect the last settled tick,
  or derive the published flag from `droughtSeverity` +
  `forageDearthTicks`.

## Verification evidence

`probes/probe-orientation.seed1.ts` (run with `bun`, seed `1`) captures three
snapshots: fresh day 1 morning, reserve exhausted at day 2 morning, and day 230
under a medium drought event. Key values are reproduced in the probe summary
of [README.md](README.md) and the raw output is
`probes/probe-orientation.seed1.out`.

