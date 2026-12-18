# Stage 2 - Alert source

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## Contract

`lat.md/engine-support.md#Zones and spatial readers` says
`src/farmbench/engine/zone-observability.ts#buildZoneAlerts` "adds zone
alerts", and `lat.md/spatial-realism.md#Field zones` defines zones as up to six
per field with their own soil/crop truth. The alert source is expected to be a
pure read over persisted state that attaches a cause chain and severity to
each alert.

## The function

`buildZoneAlerts(state)` (`zone-observability.ts:559-729`) is a pure reader; it
imports no RNG and writes nothing. It walks four sources:

| Alert | Source field | Producer of that field | Severity | Live? |
|---|---|---|---|---|
| `ZONE_COMPLETE` | `workOrder.zoneProgress` | `src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder` (work-orders.ts:1189-1223; initialised by `#createWorkOrder` at 608-612) | info | Yes |
| `ZONE_STRESS_ALERT` | `zone.pestLevel`, `zone.diseaseLevel`, `zone.sprayDamage` | pest/disease: only `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer` (1744-1787), which sources the same fields; spray: `src/farmbench/engine/spatial-nutrients-spray-health.ts#applySprayToZones` (869-884) | warn at >= 0.4, critical at >= 0.7 | Partial (spray only) |
| `FLOWER_CUT_STATUS` | flower lots with `zoneId` or a zoned lot id | `src/farmbench/engine/crop-zones.ts#harvestZone` stamps `zoneId` on the lot (1426-1431) | info | Yes |
| `PEN_HEALTH_ALERT` | `herd.cohorts[].healthPct` | `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` (cohort writes at 611-641) | warn < 70, critical < 40 | Yes |
| `WITHDRAWAL_ACTIVE` | `herd.individuals[].withdrawalUntilDay` / `healthStatus`, else `herd.treatments.length` | detail tick / treatment writers | critical | Yes |

Live-caller chains:
- `src/farmbench/engine/observe-views.ts#buildObservationTail` (5034) ->
  `zoneBriefingAlerts` -> `buildZoneAlerts` -> published in
  `Observation.alerts` (`src/farmbench/engine/observe.ts#buildObservation`,
  observe.ts:4679-4687).
- `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (61-63) ->
  `criticalWakeAlerts` -> `buildZoneAlerts`, used by
  `src/farmbench/runner/phase-advance.ts#advanceSleepDays` (287-372).
- `src/farmbench/engine/realism/zone-observation.ts#quietDayHint` (124-149) ->
  `buildZoneAlerts`.
- `src/farmbench/tools/registry/observability.ts#getZoneAlerts` (1523-1563)
  pages the same list.

## What works

- `ZONE_COMPLETE` is driven by real scheduler progress truth, and is emitted
  per zone with the order/operation/field in its cause chain.
- `PEN_HEALTH_ALERT` and `WITHDRAWAL_ACTIVE` read persisted pen/head truth and
  attach a chain that names the cohort, herd health, treatment count and the
  sale-blocking consequence.
- `FLOWER_CUT_STATUS` derives cut count, grade and vase life from persisted
  lots and attributes them to a zone through the lot's own `zoneId`.
- Every alert gets `requires` and, after `#zoneAlertGuidance`, a
  registry-validated `enablingTool` (`zone-observability.ts:508-548`).

## What is broken or missing

- **ZO-H2 (High): no live producer for zone pest/disease truth.**
  `zone.pestLevel` / `zone.diseaseLevel` are written only by
  `#applySpilloverProducer`, whose inputs are the other zones' own
  `pestLevel`/`diseaseLevel` (`spreadPestZoneToZone`,
  `spatial-nutrients-spray-health.ts:1233-1252`). Nothing seeds them: the
  agronomy zone tick (`src/farmbench/engine/crop-zones.ts#advanceZoneTick`,
  686-843) never writes them, the grid tick only reads them
  (`src/farmbench/engine/spatial/grid-tick.ts:968-969`), and `scout_field`
  only reads them (`src/farmbench/tools/registry/field-work.ts:755-762`).
  `zone.lastScoutedDay`/`lastScoutedYearIndex` are never written either (the
  only occurrence outside reads/invariants is the echoed error data in
  `src/farmbench/tools/registry/field-work-resistance.ts:188`), and
  `zone.progress` has no writer at all (`src/farmbench/engine/field-zones.ts#rollupZoneScalars`
  only reads it). The cause-chain branch "last scouted ..." is therefore
  unreachable.
- **ZO-H2 (High): the critical stress tier and its wake path are
  unreachable.** `ZONE_STRESS_ALERT` can only reach `critical` at stress >=
  0.7, but the only reachable component, `sprayDamage`, is capped at
  `SPRAY_DAMAGE_CAP` = 0.5 (`spatial-nutrients-spray-health.ts:97`,
  `#sprayDamageForDeposit` 671-695). `zone-observation.ts#isWakeWorthy`
  (89-95) only wakes for a *critical* stress alert, so multi-day sleep can
  never be interrupted by zone stress.
- **ZO-M2 (Medium): `ZONE_COMPLETE` never expires.** The loop reads
  `state.workOrders` with no status or age filter (561-589), and terminal orders
  stay in state (the observation only filters them for display,
  `observe-views.ts:4820-4821`). Every completed zone keeps re-emitting the
  same info alert for the rest of the run.
- **ZO-M3 (Medium): zone `sprayDamage` is a one-way ratchet.** The new value is
  `prior + ...` capped at 0.5 (671-695), harvest and replant keep it
  (`harvestZone` spreads the zone minus stand/status), and no tool clears it.
  Once it crosses 0.4, `quietDayHint` can never return a quiet day again
  (144-147).
- **ZO-L10 (Low): stress thresholds are inline literals.** `0.4` and `0.7`
  are not exported constants and are not disclosed in the tool output.
- **ZO-M8 (Medium):** zone alerts carry no structured ids in
  `AlertObservation.data`; only the flower alert does (`zone-observability.ts:637-657`).
- **ZO-L2 (Low):** the flower branch's fallback `#lotZoneIdFromId` (550-556)
  misparses the documented lot id `L-{field}-{zone}-{crop}-Y{year}[-cutN]`
  (`crop-zones.ts:1392`) because it splits on the last dash; engine lots carry
  an explicit `zoneId`, so only imported/legacy lots are affected.
- **ZO-L5 (Low):** `quietDayHint` (124-149) ignores non-zone critical alerts
  (emergency incidents, cash-flow, machinery), so it can report a quiet day
  while an unrelated critical alert is live.

## Fix

- Seed `zone.pestLevel`/`zone.diseaseLevel` from the agronomy zone tick's pest
  pressure and from `scout_field`'s zone-scoped read, and stamp
  `zone.lastScoutedDay`/`lastScoutedYearIndex` when scouting a zone.
- Write `zone.progress` from `workOrder.zoneProgress` at zone commit (or drop
  the field from the `get_zone_detail` contract).
- Emit `ZONE_COMPLETE` once per order-zone (persisted marker) or skip terminal
  orders.
- Add a documented recovery path for zone `sprayDamage` (nightly decay or a
  paid remediation action) and scope `quietDayHint` to actionable alerts.
- Export named threshold constants and publish them beside the alert.
