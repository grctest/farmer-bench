# 01 Orientation

## Scope

Does the agent see zone coverage and the current field multiplier before
committing?

## What the docs promise

`lat.md/scheduler.md#Coverage and zones` says coverage masks track which cells
or zones are done, and `workOrderCoverageView` publishes `zoneProgress`,
`committedZones`, `doneAcres` and the bounded coverage note.
`lat.md/scheduler.md#Coverage encoding and zone commits` says zone commits are
idempotent and emit `ZONE_COMPLETE`. The observation is the agent's read
surface (`src/farmbench/engine/observe.ts#buildObservation`).

## What the code actually exposes

- `get_observation` → `buildObservation` exposes per field:
  `zones` (id, acres, weight share, soil water, stand stage), `weedRisk` with
  `seedbank`, `ph`, `lime`, `stoneLoad`, `limeAdvice`, `nutrientAdvice`.
  (`src/farmbench/engine/observe.ts`, field projection around the `zones:`
  mapping.)
- `get_observation` work orders include `zoneProgress` and `doneAcres` from
  `src/farmbench/engine/realism/zone-observation.ts#zoneWorkOrderSlice`; they
  do **not** include `committedZones` even though
  `WorkOrderObservation` declares it (`observe.ts` line ~2880).
- `get_work_orders` returns the raw `state.workOrders`, so it does expose
  `zones`, `zoneProgress`, and `committedZones` once a zone has committed.
- Zone scoping is accepted by the shared schema-fallback path:
  `start_work_order`/field-work tools accept `zoneId`, `zoneIds`, `zones`,
  `zoneAcres` (`src/farmbench/tools/input-schema-fallbacks.ts`,
  `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs`,
  `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest`).
- Missing from the observation entirely: `residueKgHa`,
  `phosphorusStratification`, and any composed "field multiplier" value.
  `residueKgHa` exists only as a type in `observe.ts` (~line 1567) and is read
  by work-order tools; `phosphorusStratification` is a persisted field scalar
  consumed by `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`.

## Probe evidence

`probes/probe-zone-commit-live.seed1.ts` (before booking):

```
zones: [{id: "Z-01", acres: 20, weightSharePct: 50}, {id: "Z-02", acres: 20, weightSharePct: 50}]
observationExposes.weedRiskSeedbank: 0.15
observationExposes.ph: 6.5
observationExposes.stoneLoad: 2
observationExposes.residueKgHaPresent: false
observationExposes.phosphorusStratificationPresent: false
observationExposes.fieldMultiplierPresent: false
```

`get_work_orders` before booking: `[]`; after booking: `zones` and
`zoneProgress: {"Z-01":0,"Z-02":0}`.

## Result

**Partly works.** An agent can see the zones, their acre weights and zone
progress, and can scope an order to a zone. It can see two of the four
C-owned multiplier inputs (`weedRisk.seedbank`, `ph`) plus `stoneLoad`, but it
cannot see `residueKgHa`, `phosphorusStratification`, or the composed field
multiplier, and the observation's work-order view omits `committedZones`
(only raw `get_work_orders` shows it). See findings F1 and F2.
