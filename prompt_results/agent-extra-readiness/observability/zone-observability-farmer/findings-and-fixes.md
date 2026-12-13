# Findings and fixes - zone-observability farmer

Evidence class for every finding: **source-verified** (file/symbol plus live
caller chain). No dispatcher probe was run in this batch, so no finding claims
an observed runtime result. Runtime behavior is *not re-probed*.

Severity legend: High = a core guarantee is false or a signal is unusable;
Medium = a live read is misleading, dead, or rejects the documented default;
Low = a bounded defect or inconsistency; Info = documentation/test drift.

---

## ZO-01 - High - `get_zone_detail` labels every field cell as the queried zone

- Location: `src/farmbench/tools/registry/observability.ts#getZoneDetail`
  (`:1324-1332`, `:1369`).
- Live caller chain: `src/farmbench/tools/registry.ts:134-136`
  (`observabilityToolEntries`) -> dispatcher `invokeTool`
  (`src/farmbench/runner/dispatcher.ts:924`) -> `get_zone_detail`.
- Why: `totalCells` is the whole field (`widthCells * heightCells`, or a
  fabricated `round(zone.acres * 2)` without a grid, `:1324-1327`) and
  `cells = Array.from({length: totalCells}, (_, i) => ({ cellIdx: i, zoneId }))`
  (`:1328-1331`) stamps **every** cell with the requested zone. Querying zone A
  and then zone B returns the same indices twice with contradictory ownership,
  so the walk is not a partition. The engine already has the real mapping,
  `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` (`:376-419`),
  used by `get_grid_status` (`src/farmbench/tools/registry/grid.ts:53-83`).
  The call also allocates the full cell array to return 25 rows (at
  `cellM: 1`, a 40-acre field is ~162k objects per call).
- Exact fix: build the page from `zoneStripsForField(entry.field, field.acres,
  zones)[zoneId]` and enumerate only that zone's cells (strip row/col plus a
  stable cell index); when no grid world exists, return `cells: null` with the
  grid metadata instead of a fabricated list.
- Regressions: positive - walking zone A then zone B partitions the field with
  no overlap; negative - a single-zone field still covers the whole field.

## ZO-02 - High - `WITHDRAWAL_ACTIVE` ignores withdrawal expiry and never clears

- Location: `src/farmbench/engine/zone-observability.ts#buildZoneAlerts`
  (`:669-711`; individual filter `:675-680`, legacy branch `:696-711`).
- Live caller chain: `src/farmbench/engine/observe-views.ts:4384`
  (`zoneBriefingAlerts` in `buildObservation`) -> `get_observation`/prompt;
  also `src/farmbench/engine/realism/zone-observation.ts:89-104`
  (`criticalWakeAlerts`, `shouldWakeEarlyForAlerts`) -> 
  `src/farmbench/runner/phase-advance.ts:301,343`, and `quietDayHint` ->
  `src/farmbench/runner/dispatcher.ts:1589`.
- Why: the individual filter treats any defined `withdrawalUntilDay` as blocked,
  regardless of `withdrawalUntilYearIndex` or the current tick (`:675-680`);
  the legacy branch counts treatment *history* whenever no individuals exist
  (`:696-711`). The real sale gate compares the current tick
  (`src/farmbench/engine/livestock-cohorts.ts#checkAnimalSaleAllowed`
  `:741-752`), and `herdWithdrawalActive` does the same for groups
  (`src/farmbench/engine/food-safety.ts:61-69`). `withdrawalUntilDay` is stamped
  at `src/farmbench/engine/livestock-nutrition.ts:863` and no code clears it.
  Consequence: a permanent **critical** alert, `isWakeWorthy` always true
  (`zone-observation.ts:76-82`), so multi-day sleeps wake early forever and
  `quietDayHint` can never return a hint.
- Exact fix: compute `untilTick = withdrawalUntilYearIndex * 1460 +
  withdrawalUntilDay * 4` per animal and include it only while
  `state.clock.ticks < untilTick` (plus genuinely active `infected` status);
  replace the legacy count with `herdWithdrawalActive(herd, state.clock.ticks)`.
- Regressions: positive - after the withdrawal tick passes the alert disappears
  and a quiet day is possible; negative - an active withdrawal still produces
  one critical alert and still blocks sleep.

## ZO-20 - High - `ZONE_STRESS_ALERT` is unreachable in live gameplay

- Location: reader `src/farmbench/engine/zone-observability.ts:575-607`; sole
  writer `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer`
  (`:1674-1716`).
- Live caller chain: `applySpilloverProducer` is called after zone commits
  (`crop-zone-commit.ts:988,1252,1263,1340,1366,1411,1473,1507`) ->
  `zoneBriefingAlerts` -> `buildObservation`; `get_zone_alerts`
  (`observability.ts:1525`) reads the same list.
- Why: `zone.pestLevel`/`diseaseLevel` are written only by the spillover
  producer, which redistributes existing pressure between zones and never
  seeds or reduces it (`spreadPestZoneToZone` inputs are `other.pestLevel ??
  0`). Nothing else writes them: not the opening
  (`src/farmbench/engine/scenario.ts:326-372`), not `buildStripField`
  (`src/farmbench/engine/crop-zones.ts:230-267`), not the spray/fertilise zone
  commit (which writes `zoneSoils`, `weedSeedbank` and `sprayDamage` only,
  `crop-zone-commit.ts:1556-1596`). `field.zoneSpray` is documented as
  "always materialized" (`src/farmbench/engine/state/field-state.ts:169-174`)
  but has no writer at all - only a reader in
  `src/farmbench/tools/work-order-label-checks.ts:433`. Stress therefore stays
  0 from a fresh opening, and even a seeded alert cannot be cleared because no
  writer lowers the value. Tests reach the branch only by constructing
  `pestLevel` directly (`tests/unit/engine/enh-slice-28.test.ts:76-84`).
- Exact fix: wire the real producers/consumers - stamp zone pest/disease from
  `scout_field` observations (`field-work.ts:698-790`), reduce them on a
  zone-scoped spray commit and write `zoneSpray` there - or remove
  `ZONE_STRESS_ALERT` (and its guidance) until the loop exists.
- Regressions: positive - a stressed zone from a real season emits the alert
  and a treatment clears it; negative - a field without zones is unchanged.

## ZO-03 - Medium - `ZONE_COMPLETE` alerts never clear on terminal orders

- Location: `src/farmbench/engine/zone-observability.ts#buildZoneAlerts`
  (`:546-574`).
- Live caller chain: `observe-views.ts:4384`; `get_zone_alerts`
  (`observability.ts:1525-1565`).
- Why: any order with `zoneProgress[zoneId] >= 100` emits an alert on every
  read; terminal status is never checked. `completeWorkOrder` keeps
  `zoneProgress` and the order stays in `state.workOrders`
  (`src/farmbench/engine/scheduler/work-orders.ts:1192-1218,1469-1482`;
  fields at `:422-441`). With up to six zones per order the list grows
  monotonically all season and crowds the 25-alert prompt cap
  (`src/farmbench/providers/prompt.ts:217`).
- Exact fix: skip orders whose status is `complete`, `cancelled` or `failed`,
  or emit once per `order:zone` using `committedZones`/an ack key.
- Regressions: positive - a completed zoned order stops alerting; negative -
  a partially completed active order still shows the completed zone.

## ZO-04 - Medium - `zone.progress` is surfaced but has no production writer

- Location: declared `src/farmbench/engine/state/realism-contracts.ts:30`;
  read at `src/farmbench/engine/field-zones.ts:268-288` and
  `src/farmbench/tools/registry/observability.ts:1357`; validated at
  `src/farmbench/engine/state/invariants-advanced-systems.ts:262-266`.
- Live caller chain: `get_zone_detail` (`observability.ts:1223`) returns
  `progress: zone.progress ?? {}`; `rollupZoneScalars` reads it for zone
  summaries.
- Why: no assignment to `zone.progress` exists anywhere in `src/` - zone builders
  (`scenario.ts:244-300`, `soil-variable-rate.ts:402-445`) do not set it, and
  the work-order coverage lives in `order.zoneProgress`, not the zone. The read
  is therefore always `{}` (or whatever an external fixture injected).
- Exact fix: write per-operation progress onto the zone at zone commit (from
  `order.zoneProgress`/`coverage`), or delete the field and the tool key.
- Regressions: positive - a completed zone reports non-zero progress; negative
  - a legacy zone without progress still serializes as `{}`.

## ZO-05 - Medium - `zone.lastScouted*` is surfaced but has no production writer

- Location: declared `src/farmbench/engine/state/realism-contracts.ts:27-28`;
  validated `src/farmbench/engine/field-zones.ts:140-146`; read at
  `src/farmbench/engine/zone-observability.ts:598-600` and
  `src/farmbench/tools/registry/observability.ts:1350-1356`.
- Live caller chain: `zoneBriefingAlerts` -> `buildObservation`; 
  `get_zone_detail` -> dispatcher.
- Why: `scout_field` records only field-level `scoutingHistory`
  (`src/farmbench/tools/registry/field-work.ts:915-955`); the only appearance
  of `lastScoutedDay` outside readers is a gate payload
  (`field-work-resistance.ts:191`). No code stamps a zone. The
  `ZONE_STRESS_ALERT` cause-chain branch for a zone scout is therefore dead
  (always "no zone scout on record"), and `get_zone_detail.lastScouted` is
  always `null`.
- Exact fix: on a zone-scoped scout, stamp the zone's `lastScoutedYearIndex`/
  `lastScoutedDay`; otherwise remove the fields and the dead cause branch.
- Regressions: positive - scouting zone Z-01 shows its date in the next alert;
  negative - unscouted zones keep the field-age fallback text.

## ZO-06 - Medium - `get_herd_status` default limit violates its own 25 cap

- Location: `src/farmbench/tools/registry/foundation.ts:1041-1085` (default at
  `:1053-1056`, guard at `:1057-1079`); `herdStatus` default
  `src/farmbench/tools/registry/foundation.ts:283-292`;
  `ANIMAL_PAGE_LIMIT = 50` at `src/farmbench/engine/livestock-cohorts.ts:71`.
- Live caller chain: dispatcher -> `get_herd_status` -> `herdStatus` ->
  `paginate(table.animals, cursor, limit)` (`foundation.ts:732`).
- Why: when `limit` is omitted, the handler uses 50, then the guard rejects
  anything above 25 for `detail != herd` with `BATCH_TOO_LARGE`. The published
  schema advertises `default: 25, maximum: 25` (`foundation.ts:159-164`), so the
  documented default cannot be used. The cursor is not validated at all.
- Exact fix: default detail reads to `OBS_PAGE_MAX` (25) and validate the
  cursor with `pagingError`, or apply the schema default before the handler.
- Regressions: positive - `{detail:'individual'}` returns the first 25 head;
  negative - `{detail:'herd'}` output is unchanged and `limit: 26` still
  returns `BATCH_TOO_LARGE`.

## ZO-07 - Medium - Expired sensors are still described as tightening reads

- Location: `src/farmbench/engine/zone-observability.ts#sensorScopeNote`
  (`:716-745`); callers
  `src/farmbench/tools/registry/observability.ts:1181` (`get_field_status`)
  and `:1372` (`get_zone_detail`) pass raw `infoNetwork.sensors`.
- Live caller chain: tools -> `sensorScopeNote`; the noise model itself is
  `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` (`:185-202`).
- Why: the note claims "noise tightened on covered zones/cells only", but the
  actual multiplier filters through `activeSensors`/`infoNotExpired`
  (`info-sensors.ts:156-169`). An expired sensor still claims a fidelity
  benefit that no longer exists.
- Exact fix: pass `activeSensors(sensors, { yearIndex: clock.yearIndex, day:
  clock.day })` to `sensorScopeNote` (and optionally name expired devices).
- Regressions: positive - after expiry the note says full noise applies;
  negative - on the expiry day (inclusive) it still says covered.

## ZO-08 - Medium - One cursor drives zones, lots and heads in `get_nav_breakdown`

- Location: `src/farmbench/tools/registry/observability.ts#getNavBreakdown`
  (`:1476-1516`).
- Live caller chain: dispatcher -> `get_nav_breakdown`; lists reconcile to
  `computeNav` (`src/farmbench/engine/scoring.ts:1955-1957`).
- Why: `zones`, `lots` and `heads` are paginated with the same `cursor`/`limit`
  but have different totals. `zonesNextCursor`, `lotsNextCursor` and
  `headsNextCursor` therefore disagree; an agent that follows the last cursor it
  read for one section silently abandons the others unless it knows to pass
  `section=`.
- Exact fix: accept per-section cursors (`zonesCursor`, `lotsCursor`,
  `headsCursor`) or return one `nextCursor` only when all requested sections are
  exhausted, plus per-section `hasMore`.
- Regressions: positive - walking lots to the end returns every lot regardless
  of zone count; negative - `section:'zones'` output is unchanged.

## ZO-09 - Medium - Pen-health alerts read only the cohort table

- Location: `src/farmbench/engine/zone-observability.ts#buildZoneAlerts`
  (`:645-668`).
- Live caller chain: `zoneBriefingAlerts` -> `buildObservation`; 
  `get_zone_alerts`; `criticalWakeAlerts`.
- Why: `PEN_HEALTH_ALERT` derives only from `herd.cohorts[].healthPct`. The
  default livestock detail is `individual`
  (`src/farmbench/engine/run-config.ts:135-147`), and `herd.individuals` is the
  authoritative per-head table once materialized
  (`src/farmbench/engine/livestock-cohorts.ts:238-263`). A herd represented only
  by individuals has no persisted cohort row to read (cohorts are derived on
  read, e.g. `foundation.ts:726-732`), so a sick pen can produce no alert.
- Exact fix: fold individual health into the pen signal - count head whose
  `healthStatus` is `infected`/`treated` or whose BCS/health is below the
  thresholds, and name them in the cause chain.
- Regressions: positive - an individual-detail herd with infected head emits a
  warn/critical pen alert; negative - a healthy herd emits nothing and
  cohort-only herds are unchanged.

## ZO-10 - Low - Briefing mapping drops structured cause-chain and zone fields

- Location: `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts`
  (`:40-56`) over `ZoneAlert`
  (`src/farmbench/engine/zone-observability.ts:473-491`).
- Live caller chain: `observe-views.ts:4384` -> `buildObservation`.
- Why: `causeChain` survives only as `<-`-joined text inside `message`;
  `zoneId`, `fieldId`, `cutCount`, `flowerGrade` and `vaseLifeDaysRemaining` are
  dropped, although `AlertObservation.data` exists
  (`src/farmbench/engine/observe.ts:1707`) and `get_zone_alerts` returns the raw
  objects intact (`observability.ts:1557-1564`).
- Exact fix: populate `data` with `{ type, causeChain, zoneId, fieldId,
  cutCount, flowerGrade, vaseLifeDaysRemaining }` where present.
- Regressions: positive - an agent can pass `data.zoneId` to `scout_field`
  without parsing; negative - message text stays identical.

## ZO-11 - Low - `paginate` sanitizes instead of validating; movement page bypasses the cap

- Location: `src/farmbench/engine/zone-observability.ts#paginate` (`:39-60`);
  `src/farmbench/tools/registry/foundation.ts:1041-1093`;
  `src/farmbench/engine/livestock-movements.ts#movementPage` (`:408-427`).
- Live caller chain: `get_herd_status`, `get_livestock_movements` -> dispatcher.
- Why: `paginate` maps an invalid cursor to 0 and an invalid limit to 25
  (`:44-48`) instead of erroring, `get_herd_status` never validates the cursor,
  and `get_livestock_movements` defaults to 50 (`HERD_MOVEMENT_PAGE`, `:56`)
  and clamps to 200 in `movementPage` (`:419`), bypassing `OBS_PAGE_MAX`.
- Exact fix: validate cursor/limit in every paged handler (or make `paginate`
  return a validation error) and align the movement ledger with the 25 cap.
- Regressions: positive - `cursor: -1` returns `VALIDATION_ERROR`; negative -
  valid cursors page exactly as today.

## ZO-12 - Low - `get_zone_alerts` accepts an arbitrary `type` string

- Location: `src/farmbench/tools/registry/observability.ts#getZoneAlerts`
  (`:1553-1556`).
- Live caller chain: dispatcher -> `get_zone_alerts`.
- Why: `type` is used as a filter with no membership check against the five
  `ZoneAlert` types (`zone-observability.ts:475-480`), so a typo returns an
  empty page indistinguishable from "no alerts of that type".
- Exact fix: validate against the five known types and return
  `VALIDATION_ERROR` listing them.
- Regressions: positive - `ZONE_STRES_ALERT` is rejected; negative - a valid
  type filters as before.

## ZO-13 - Low - `lotZoneIdFromId` cannot parse the canonical zoned lot id

- Location: `src/farmbench/engine/zone-observability.ts#lotZoneIdFromId`
  (`:535-541`); id format at `src/farmbench/engine/crop-zones.ts:1407`.
- Live caller chain: `buildZoneAlerts` `FLOWER_CUT_STATUS` (`:608-644`).
- Why: for `L-<field>-<zone>-<crop>-Y<year>[-cutN]` the helper strips
  `L-<field>-` then takes everything before the **last** hyphen, yielding
  `<zone>-<crop>-Y<year>` rather than `<zone>`. It is masked today because
  zoned harvest lots also carry an explicit `zoneId`
  (`crop-zones.ts:1440-1443`), so the fallback is rarely reached.
- Exact fix: rely on the explicit `zoneId` only, or parse `Z-\d+` at the start
  of the remainder.
- Regressions: positive - a flower lot with only an id still matches its zone;
  negative - explicit-`zoneId` matching is unchanged.

## ZO-14 - Low - `get_zone_detail` reports field stand, not zone stand/soil

- Location: `src/farmbench/tools/registry/observability.ts#getZoneDetail`
  (`:1277-1279`, `:1305`, `:1340-1357`); zone truth types at
  `src/farmbench/engine/state/field-state.ts:160-182`.
- Live caller chain: dispatcher -> `get_zone_detail`.
- Why: `cropId` mixes zone and field stand (`:1340-1344`), `stage` comes from
  `field.cropStand` (`:1346`), and per-zone `zoneSoils`/`zone.cropStand` are not
  exposed even though the description advertises "soil/stand/prescription".
  Also, when a precision-grid soil test is pending, `field.zones ?? ...`
  short-circuits the pending check (`:1277-1279`), so this tool serves zones
  while `get_field_status` suppresses them (`:546-559`).
- Exact fix: report the zone's own stand and `zoneSoils[zoneId]`, and gate on
  `prescriptionsPending` consistently with `get_field_status`.
- Regressions: positive - two zones with different stands report different
  stages; negative - a field without zones still falls back to the field stand.

## ZO-15 - Low - `get_field_status` zone rows omit the advertised soil/stand summary

- Location: `src/farmbench/tools/registry/observability.ts#getFieldStatus`
  (`:551-559`; description `:502-506`).
- Live caller chain: dispatcher -> `get_field_status`.
- Why: zone rows carry only `zoneId`, `acres`, `cropId`, `yieldPotentialPct`;
  no per-zone soil or stand summary is present despite the tool description.
- Exact fix: include a compact per-zone soil/stand view (or correct the
  description).
- Regressions: positive - a zone row names its soil class and stand stage;
  negative - the field-level payload is unchanged.

## ZO-16 - Low - `get_grid_status` reads process-global tick stats, not the session world

- Location: `src/farmbench/tools/registry/grid.ts:95`;
  `src/farmbench/engine/spatial/grid-tick.ts#lastGridTickStats` (`:287-291`).
- Live caller chain: dispatcher -> `get_grid_status` with a session
  `gridWorld` in context.
- Why: `lastGridTickStats(world?)` prefers `world.lastStats`, but the tool calls
  it with no argument and falls back to the module-global store. In a process
  with concurrent runs the LOD/checksum telemetry can belong to another run.
- Exact fix: pass `context.gridWorld` (`grid.ts:95`).
- Regressions: positive - telemetry matches the session world; negative -
  single-run output is identical.

## ZO-17 - Low - The 25-row page cap bounds rows, not payload bytes

- Location: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
  (`:253-288`); `MAX_TOOL_RESULT_BYTES = 512 KiB`
  (`src/farmbench/runner/limits.ts:22`); page builders in
  `src/farmbench/tools/registry/observability.ts:1180-1208`.
- Live caller chain: dispatcher `invokeToolInternal` -> `boundToolResultData`.
- Why: `limit` bounds item count only. A 25-row `get_field_status` page with
  large nested arrays can exceed the byte cap, at which point the whole page is
  replaced by a truncation envelope and the agent loses the rows it paged for.
- Exact fix: make the page byte-aware (stop before the cap and return the next
  cursor) or summarize nested arrays instead of dumping them per row.
- Regressions: positive - a large page still returns usable rows plus a cursor;
  negative - small pages are byte-identical.

## ZO-18 - Low - `zoneGrowingLines` misattributes mixed direct/apportioned zones

- Location: `src/farmbench/engine/zone-observability.ts#zoneGrowingLines`
  (`:196-238`).
- Live caller chain: `computeDetailedNav` (`src/farmbench/engine/scoring.ts:1955-1957`);
  `get_nav_breakdown` (`observability.ts:1476-1479`).
- Why: when some zones carry direct stands and others do not,
  `perZoneDirect.every(...)` is false, so the whole field total is apportioned
  by `acres x yieldPotential` and the zones with direct stands lose their direct
  valuation. The total still reconciles, but the per-zone lines are wrong.
- Exact fix: value direct zones directly, then apportion `fieldTotal - direct`
  across the remaining zones (guarding the total).
- Regressions: positive - a half-direct field reports the direct zone's own
  value; negative - the all-direct and all-apportioned cases are unchanged.

## ZO-19 - Info - The "legacy standard shape" test contradicts the unconditional opening zones

- Location: `tests/unit/engine/realism-legacy.test.ts:50-66` vs
  `src/farmbench/engine/scenario.ts:724-745` and
  `src/farmbench/engine/run-config.ts:83-96`; contract
  `lat.md/spatial-realism.md:3-5`.
- Why: the test asserts `field.zones` is `undefined` and
  `zoneBriefingAlerts(run.state)` is `[]` for a fresh `createRun`, but the
  canonical opening always attaches zones and the project has a single realism
  mode (no standard/realism toggle). Either the test is stale or the opening
  contract regressed. Tests were not run in this batch, so this is a
  source-level inconsistency, not a claimed failure.
- Exact fix: build the legacy shape explicitly in the test fixture (no zones,
  cohorts, individuals or grid) instead of expecting it from `createRun`, and
  keep a separate assertion for the real opening.
- Regressions: positive - the legacy-shape contract is tested on an explicit
  legacy state; negative - the realism opening test still asserts zones exist.
