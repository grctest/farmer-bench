# Findings and fixes - zone observability

**Verdict: READY-WITH-GAPS.** The four zone/grid/herd read tools are live and
routed, the 25-row cap is enforced by refusal, and the cause chain is preserved
into `AlertObservation`. But the paged herd read rejects its own default limit,
the per-zone pest/disease/progress producers are missing (making the critical
zone-stress wake path unreachable), `get_zone_detail` reads the field stand
instead of the zone stand, and no fixed-seed season lane exercises the slice.

Evidence: source-verified (docs + source + callers traced). Runtime probes: none
(static-only per the runner brief). Every finding cites a file/symbol pair and
its live-caller chain.

Counts: **High 3, Medium 11, Low 10.**

---

## High

### ZO-H1 - `get_herd_status` detail pages reject their own default limit

- Evidence: `src/farmbench/tools/registry/foundation.ts#invokeE2`
  (foundation.ts:1062-1099) defaults `limit` to
  `src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT` (`50`,
  livestock-cohorts.ts:63) when the caller omits it, then rejects any
  `detail !== 'herd'` call with `limit > 25` as `BATCH_TOO_LARGE`. The schema
  advertises `maximum: 25, default: 25` (foundation.ts:161-167), but
  `src/farmbench/runner/tool-validation.ts#validateToolArgs` (252-327) injects
  no defaults.
- Live-caller chain: `src/farmbench/runner/dispatcher.ts#invokeTool` ->
  `foundationToolEntries` -> `#invokeE2('get_herd_status')` -> `#herdStatus`
  (foundation.ts:304-775) -> `livestock-cohorts.ts#paginate` (753, 810-825).
- Impact: `get_herd_status({detail:'individual'})` and `{detail:'cohort'}`
  fail on the opening farm; the paged herd read is only usable if the agent
  guesses to pass `limit <= 25`.
- Fix: in `#invokeE2`, default to `Math.min(ANIMAL_PAGE_LIMIT, 25)` for detail
  reads (or clamp before the guard); keep the 25 cap; add a regression case
  with an omitted limit.

### ZO-H2 - Zone stress observability has no live producer; the critical wake path is unreachable

- Evidence: `src/farmbench/engine/zone-observability.ts#buildZoneAlerts`
  (590-621) reads `zone.pestLevel`, `zone.diseaseLevel`, `zone.sprayDamage`,
  `zone.lastScoutedYearIndex`, `zone.lastScoutedDay`. The only writer of
  pest/disease is `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer`
  (1744-1787), whose inputs are other zones' same fields through
  `src/farmbench/engine/spatial-nutrients-spray-health.ts#spreadPestZoneToZone`
  (1233-1252) - no path seeds them. The agronomy zone tick
  (`src/farmbench/engine/crop-zones.ts#advanceZoneTick`, 686-843) never writes
  them; `src/farmbench/engine/spatial/grid-tick.ts` (968-969) and
  `src/farmbench/tools/registry/field-work.ts#scout` (755-762) only read them.
  `zone.lastScouted*` is never written (only echoed at
  `src/farmbench/tools/registry/field-work-resistance.ts:188`), and
  `zone.progress` has no writer (only read by
  `src/farmbench/engine/field-zones.ts#rollupZoneScalars`, 254-296).
  `SPRAY_DAMAGE_CAP` is 0.5 (`spatial-nutrients-spray-health.ts:97`), below the
  0.7 critical threshold, and `src/farmbench/engine/realism/zone-observation.ts#isWakeWorthy`
  (89-95) wakes only on a critical stress alert.
- Live-caller chain: `src/farmbench/engine/observe-views.ts#buildObservationTail`
  (5034) -> `zoneBriefingAlerts` -> `buildZoneAlerts`; and
  `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (61-63) ->
  `criticalWakeAlerts` -> `buildZoneAlerts` -> `phase-advance.ts#advanceSleepDays`
  (287-372).
- Impact: `ZONE_STRESS_ALERT` can only ever fire as `warn` after repeated
  large-weed herbicide passes; `critical` and wake-on-zone-stress never fire;
  `get_zone_detail`'s pest/disease/lastScouted/progress fields are permanently
  null or `{}`.
- Fix: seed zone pest/disease from the agronomy zone tick and from zone-scoped
  scouting, stamp `lastScouted*` on scouting, write `zone.progress` from
  `workOrder.zoneProgress` at zone commit, and export the 0.4/0.7 thresholds.

### ZO-H3 - `get_zone_detail` reports the field stand, not the zone stand

- Evidence:
  `src/farmbench/tools/registry/observability.ts#getZoneDetail` sets
  `cropId: zone.cropId ?? field.cropStand?.cropId ?? null` and
  `stage: field.cropStand?.stage ?? null` (observability.ts:1343-1344).
  Zoned planting writes only `zone.cropStand` and never `field.cropStand`
  (`src/farmbench/engine/crop-zones.ts#plantZone`, 548-600; no field-stand write
  exists in `crop-zone-commit.ts`).
- Live-caller chain: dispatcher -> `getZoneDetail` -> `observabilityToolEntries`
  (2903-2923), discovered from `lat.md/crop-operations.md#Operation handlers`.
- Impact: a zone actually planted with a stand reports `stage: null` and
  `cropId: null` (or another stand's values), so the agent cannot see crop or
  stage per zone; `get_field_status`'s zone rows have the same gap
  (`describeFieldZones` carries only `zone.cropId`, observability.ts:549-557).
- Fix: resolve `cropId`/`stage` from `zone.cropStand` first, then fall back to
  the field stand.

---

## Medium

### ZO-M1 - Paged zone NAV lines do not reconcile to the NAV they audit

- Evidence: `src/farmbench/engine/scoring.ts#computeDetailedNav` (1916-1937)
  documents "zone lines sum to growingCrops", but
  `src/farmbench/engine/zone-observability.ts#zoneGrowingLines` (151-261) is a
  parallel valuation that omits the per-zone grid quality factor applied by
  `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` (50-64), apportions
  a field stand differently when only some zones have stands, and does not
  borrow a field stand's valuation terms.
- Live-caller chain: `src/farmbench/engine/state/nav.ts#detailedNavSync` and
  `src/farmbench/tools/registry/observability.ts#getNavBreakdown` (1474-1481)
  page the lines.
- Impact: an agent auditing a zone's NAV sees a number that can disagree with
  the scored growing-crop bucket; there is no assertion to catch it.
- Fix: implement `zoneGrowingLines` over `zoneCropValues` (one authority) and
  assert `sum(zoneLines) === nav.growingCrops` in `computeDetailedNav`.

### ZO-M2 - `ZONE_COMPLETE` alerts accumulate forever

- Evidence: `buildZoneAlerts` loops `state.workOrders` with no status or age
  filter (561-589) and emits one info alert per zone at 100%. Terminal orders
  remain in state; only the observation view filters them
  (`observe-views.ts:4820-4821`). `mergeAlertsById` dedupes by id only within
  one call (`observe-alerts.ts:4690-4704`).
- Live-caller chain: `buildObservationTail` -> `Observation.alerts`
  (observe.ts:4679-4687); `getZoneAlerts` (1523-1563).
- Impact: every completed zone keeps re-emitting its alert for the rest of the
  year, inflating observations/prompts and the "briefing deltas" payload with
  stale info rows.
- Fix: skip terminal orders or emit once per `(order, zone)` behind a persisted
  marker; cap the list.

### ZO-M3 - Zone `sprayDamage` is a one-way ratchet with no remediation

- Evidence: `spatial-nutrients-spray-health.ts#sprayDamageForDeposit`
  (671-695) computes `prior + increments` capped at `SPRAY_DAMAGE_CAP` 0.5,
  and `#applySprayToZones` (869-884) writes it. Harvest/replant preserve it
  (`src/farmbench/engine/crop-zones.ts#harvestZone`, 1476-1479). No tool or
  night pass reduces it (grep over `src/farmbench`).
- Live-caller chain: zone spray commit (`crop-zone-commit.ts:1434-1494`) ->
  `applySprayToZones`; `quietDayHint` (zone-observation.ts:124-149) reads it.
- Impact: once a zone crosses 0.4, `quietDayHint` can never return a quiet day
  again for the rest of the run, and the warn alert never clears.
- Fix: add nightly decay or a paid remediation action, or scope the quiet-day
  check to actionable alerts.

### ZO-M4 - Schemas advertise page limits the handler rejects

- Evidence: `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  declares `limit.maximum: 200` for `get_fields` (378), `get_inventory` (433),
  `get_work_orders` (462) and `get_notices` (487), while
  `zone-observability.ts#pagingError` (78-80) rejects anything above
  `OBS_PAGE_MAX` 25. The generated schemas for `get_zone_detail`,
  `get_zone_alerts` and `get_grid_status` type `limit` as an unbounded number
  (`input-schema-fallbacks.ts#toolArgSchema` + `input-schema-fallbacks.json`).
- Live-caller chain: dispatcher -> `validateToolArgs` accepts the schema ->
  handler -> `pagingError` -> `BATCH_TOO_LARGE`.
- Impact: a schema-valid request fails; the agent cannot discover the real cap
  from the schema.
- Fix: declare `maximum: 25` in the hand-written schemas and in
  `TYPED_TOOL_ARGS` for the generated ones (or raise `OBS_PAGE_MAX`).

### ZO-M5 - `get_zone_detail` materialises every field cell and misattributes them to one zone

- Evidence: `#getZoneDetail` builds
  `Array.from({length: gridRef.widthCells * gridRef.heightCells}, ...)` and
  labels every entry `{cellIdx, zoneId}` (observability.ts:1322-1330), then
  pages 25 at a time (1330). At the opening field (widthM 200, lengthM 809,
  1 m cells; `scenario.ts:707-750`) that is 161,800 objects per call, all
  attributed to the requested zone.
- Live-caller chain: dispatcher -> `getZoneDetail`.
- Impact: O(field cells) allocation per page request, and the page content is
  wrong for multi-zone fields (cells outside the zone are labelled with it)
  and useless (no cell state).
- Fix: derive the zone's row strips with
  `spatial/grid-tick.ts#zoneStripsForField` and page over those indices (or
  over real per-cell layer values) without materialising the field.

### ZO-M6 - Legacy-shape fidelity claim is false for a treated herd

- Evidence: `src/farmbench/engine/realism/zone-observation.ts` header (1-5)
  claims empty slices and byte-identical observations without zones, cohorts
  or grid. `buildZoneAlerts` still emits `WITHDRAWAL_ACTIVE` when
  `herd.treatments.length > 0` and `herd.individuals.length === 0`
  (zone-observability.ts:710-726), and `zoneWorkOrderSlice` emits `doneAcres`
  for any order with `coverage` even without zones (zone-observation.ts:31-41).
- Live-caller chain: `buildObservationTail` -> `zoneBriefingAlerts` ->
  `Observation.alerts`.
- Impact: a legacy observation is not byte-identical with the module present
  vs absent; the documented guarantee cannot be relied on for restored saves.
- Fix: gate the legacy withdrawal alert behind an explicit seam (or amend the
  contract) and add a legacy golden hash with a treated, individual-less herd.

### ZO-M7 - `critical` severity is published through a cast; `warn` is lost

- Evidence: `zoneBriefingAlerts` writes `'critical' as NonNullable<AlertObservation['severity']>`
  (zone-observation.ts:50-55), but `AlertObservation.severity` is
  `EventState['severity']` (`observe.ts:2012`) = `'low'|'medium'|'high'`
  (`state/record-state.ts:122-134`). `warn` maps to `medium`, and no field
  retains the original zone severity.
- Live-caller chain: observation merge -> prompt ranking
  (`prompt.ts#selectPromptAlerts`, 282-290).
- Impact: consumers switching on the declared union miss critical; severity is
  not faithfully preserved.
- Fix: widen the union to include `'critical'` (or add `zoneSeverity`) and
  publish the original severity.

### ZO-M8 - Zone alerts omit structured ids needed by their enabling tools

- Evidence: only `FLOWER_CUT_STATUS` sets `zoneId`/`fieldId` in `data`
  (zone-observability.ts:637-657). `ZONE_COMPLETE` (570-584),
  `ZONE_STRESS_ALERT` (606-619), `PEN_HEALTH_ALERT` (668-681) and
  `WITHDRAWAL_ACTIVE` (698-709, 713-724) publish none, though
  `AlertObservation.data` is documented as "structured ids/kinds an enabling
  tool needs, without message parsing" (`observe.ts:2019-2020`).
- Live-caller chain: observation -> prompt -> agent.
- Impact: the agent must parse free text to supply `zoneId`/`cohortId` to the
  named tool.
- Fix: attach `{zoneId, fieldId}`, `{herdId, cohortId}` or `{herdId}` per type.

### ZO-M9 - `get_fields` swallows pagination errors as `OK`

- Evidence: `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  `get_fields` returns `code: 'OK'` unconditionally and only forwards
  `optionalPage(...).data` (381-415), unlike `get_inventory`,
  `get_work_orders` and `get_notices`, which propagate `paging.code`
  (436-444, 465-469, 490-494).
- Live-caller chain: dispatcher -> `get_fields` -> `optionalPage` ->
  `pagingError`.
- Impact: an over-limit or invalid-cursor call reports success with an error
  payload; an agent may treat the page as delivered.
- Fix: return `{ state, code: paging.code, data: paging.data }` like the
  sibling tools.

### ZO-M10 - `get_grid_status` recomputes the whole-world live checksum per field row

- Evidence: `src/farmbench/tools/registry/grid.ts#liveGridSummary` calls
  `gridLiveChecksum(world)` inside each field's row (grid.ts:101, called from
  the row map at 217). `src/farmbench/engine/spatial/grid-tick.ts#gridLiveChecksum`
  (295-319) hashes every raster, weight, accumulator and `qDay` array of every
  field in the world. The value ignores the field argument, so every row
  reports the same whole-world checksum.
- Live-caller chain: dispatcher -> `get_grid_status`.
- Impact: O(fields x grid bytes) per tool call as the farm expands, and a
  per-field value that is actually global.
- Fix: compute the checksum once before the row map; expose per-field digests
  if per-row identity is wanted.

### ZO-M11 - No fixed-seed evidence lane exercises zone observability

- Evidence: `src/farmbench/runner/scripted.ts` has no zone reference;
  `docs/reference/scripted-year-baseline.json` contains zero "zone"
  occurrences; no lifecycle driver, persona, scenario or lens references
  `get_zone_detail`, `get_zone_alerts`, `get_grid_status` or zone scope (grep
  over `src/farmbench/runner/`). The golden canary is a 24-tick no-op.
- Live-caller chain: `scripts/check-reference-year.ts` -> scripted year.
- Impact: a 365-day fixed-seed run cannot show zone reads working, and no
  committed artifact would fail on regression.
- Fix: add a zone-scoped fixed-seed driver/persona that exercises all four read
  tools, walks pages, and commits a hash-bearing artifact checked for drift.

---

## Low

### ZO-L1 - `paginate` silently normalises invalid cursor/limit

- Evidence: `zone-observability.ts#paginate` (41-62) maps a bad cursor to 0 and
  a bad limit to 25. All current tools call `#pagingError` first, so this is
  latent.
- Fix: return/throw a typed error, or make `pagingError` mandatory in the
  exported contract.

### ZO-L2 - `lotZoneIdFromId` misparses the documented zoned lot id

- Evidence: `zone-observability.ts#lotZoneIdFromId` (550-556) takes the
  substring before the last dash. For `L-F-001-Z-01-cut_flowers-Y0`
  (`crop-zones.ts#harvestZone`, 1392) it returns `Z-01-cut_flowers`, not
  `Z-01`. Engine lots carry an explicit `zoneId`, so this only affects legacy
  lots.
- Fix: parse against the known field prefix and the `-Y<year>[-cutN]` suffix,
  or drop the fallback.

### ZO-L3 - `get_herd_status` herd-level read ignores cursor/limit

- Evidence: `#herdStatus` returns the base record for every matching herd at
  `detail: 'herd'` (foundation.ts:304-318, 746); only cohort/individual detail
  pages.
- Fix: paginate the herd list or document that `cursor` applies per herd.

### ZO-L4 - `get_zone_detail` hides all prescriptions while any precision-grid test is pending

- Evidence: `prescriptionsPending` is true if any pending precision-grid test
  exists on the field, and then all prescriptions are returned empty
  (observability.ts:1303-1314) even for zones whose prescriptions came from a
  completed test.
- Fix: match the pending test to its zone/sample plan instead of the whole
  field.

### ZO-L5 - `quietDayHint` ignores non-zone critical alerts

- Evidence: `zone-observation.ts#quietDayHint` (124-149) checks work orders,
  obligations/scheduled deadlines and zone/pen alerts only; an emergency
  incident, cash-flow alert or machine breakdown with no work order does not
  clear it.
- Fix: feed the merged critical alert set (or document the narrow meaning in
  the returned string).

### ZO-L6 - Horizon clamp can overshoot the attempt horizon by one day

- Evidence: `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon`
  (859-871) returns `Math.max(1, remaining)`; when `remaining` is 0 or
  negative, a 1-day sleep still advances past the horizon.
- Fix: return `null`/reject when `remaining < 1` instead of forcing 1.

### ZO-L7 - `WITHDRAWAL_ACTIVE` points at a read tool

- Evidence: `ZONE_ALERT_GUIDANCE.WITHDRAWAL_ACTIVE.enablingTool` is
  `get_herd_status` (zone-observability.ts:527-530), while the real choices are
  selling a clean `animalIds` subset or treatment (`manage_livestock`).
- Fix: name the sale/treatment tool and keep the read as secondary.

### ZO-L8 - Unknown `herd_id` returns `OK` with an empty list

- Evidence: `#herdStatus` filters by id and returns `[]` (foundation.ts:316-318);
  the envelope is `OK` (1100-1106).
- Fix: return `UNKNOWN_ID` when an explicit id matches nothing.

### ZO-L9 - Zone-id lookup is first-match across fields

- Evidence: `#getZoneDetail` scans `state.fields` and returns the first zone
  match when `fieldId` is omitted (observability.ts:1269-1302). Zone ids are
  only field-scoped (the advanced-systems invariant checks uniqueness per
  field), so two fields sharing a zone plan are ambiguous.
- Fix: require `fieldId` when multiple fields match, or make zone ids globally
  unique.

### ZO-L10 - Stress thresholds are inline literals

- Evidence: `0.4` and `0.7` in `buildZoneAlerts` (zone-observability.ts:605-609)
  are not exported constants and are not published in the tool output.
- Fix: name and export them and include them in the alert payload or schema
  description.

---

## Verified working (not findings)

- All four zone/grid/herd readers are registered, phase-open and routed;
  `get_grid_status` receives `gridWorld`/`rollupCache`/`seed`/`db`/`runId` from
  the dispatcher.
- `OBS_PAGE_MAX` = 25 is enforced by `paginate` and by `pagingError`; over-limit
  is refused rather than silently truncated.
- The offset walk is exact-once on a static array (`nextCursor` advances by the
  returned slice length).
- `ZONE_COMPLETE`, `PEN_HEALTH_ALERT`, `WITHDRAWAL_ACTIVE` and
  `FLOWER_CUT_STATUS` read persisted state and attach cause chains and
  registry-validated enabling tools.
- `zoneBriefingAlerts` preserves the cause chain in the message, the
  `causeChain` field and `data.causeChain`; the prompt ranking understands
  `critical`.
- Zoned work settles real state per zone through `crop-zone-commit.ts` and the
  grid tick; `zoneCropValues` feeds scored NAV from `cropAssetValues`.
