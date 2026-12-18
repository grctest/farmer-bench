# Findings and fixes - flood and waterlogging

Re-audit after remediation. Severity-ranked, source-verified from current `src/`
unless labelled otherwise. Evidence labels: **source-verified** (read in current
source), **committed-artifact** (test/reference file in the repo, not executed
here), **historical** (prior report claim). **No runtime probe was run**: no
tests, check chain or 365-day simulation were executed in this re-audit.

Prior-report ids (H1, H2, M1, M2, M3, L1, L2) are kept for traceability; new
findings are N1-N11.

## Resolved since previous audit

- **L2. Pond depth is instantaneous, not persisted - Resolved.** Current code
  persists it: `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  writes `drainage = { ...drainage, pondDepthMm }` (lines ~388-390) and
  `src/farmbench/engine/automation.ts#advanceDrainageNight` writes
  `pondDepthMm: effects.pondDepthMm` (line ~378). It is read back by
  `src/farmbench/engine/observe-views.ts` (lines ~3523-3535, `pondDepthMm` and
  `pondedMm`) and by `get_drainage_risk`
  (`src/farmbench/tools/registry/observability.ts` lines ~2488-2491). Caveat:
  the value is observation-only and is structurally zero on production tiled
  fields - see N1 and N7.
- **Stage-3 High from the previous stage doc (tile drainage called without
  `hours`, so a full day's capacity was removed every quarter-day tick; the doc
  cross-referenced a nonexistent finding "F2") - Resolved in the working tree.**
  `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
  now passes `hours: 6` to `tileDrainageForSoilWater` (lines ~309-318), i.e. one
  day of design capacity per day across four ticks. Evidence label:
  source-verified (uncommitted working-tree change).
- **Prompt-briefed item: observation ignored persisted pond depth - Verified
  resolved.** Same evidence as L2 above. (This item was not in this folder's
  previous findings-and-fixes.md; it came from the prompt's remediation note.)
- **Prompt-briefed item: no replant advice - Verified resolved.**
  `get_replant_advice` is registered at
  `src/farmbench/tools/registry/observability.ts` lines ~2731-2813 and returns
  crusting loss, population vs trigger, feasibility and the persisted
  `replantRecommended`. Caveat: it has no drown-specific branch - see N5.
- **Prompt-briefed item: proof gap - Only partially resolved.** The committed
  test `tests/unit/engine/enh-slice-27b.test.ts` (lines ~373-442) pins that the
  Night write follows the run climate regime, but it constructs its own drainage
  record with `wetSpotFraction: 0.25` and its own comment says "with none the
  pond depth is always zero". Production never sets a non-zero wet-spot
  fraction (N1), so the proof covers a test-only state. Committed-artifact.

## Open findings

### High

#### H1 (prior). Calibrated major-flood band never reaches the natural flood event

- **Status: Still present.**
- Evidence: `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`
  and `#majorFloodDurationTicks` derive 17.5 days / 70 ticks from
  `CALIBRATED_EXTREMES.major_flood.severityBands.zeroTrafficabilityDays` `[14, 21]`
  (lines ~336-345, 477-486). The only consumer is
  `src/farmbench/engine/events.ts#armCatalogEvent` (lines ~367-370), used by
  `arm_disaster_campaign` with `eventId`. The rolled natural flood builds
  `expiresAtTick` from `definition.duration_ticks` (lines ~841-848), and
  `src/farmbench/catalog/data/events/events.json` sets flood
  `duration_ticks: 12` (3 days). The band's `lowlandYieldLoss: [1, 1]` has no
  consumer at all (grep-verified).
- Additional seam: an armed flood gets the 70-tick calibrated window but is
  never processed by the incident-open loop (lines ~1102-1143 only iterate
  events triggered in that tick), so it opens no flood incident and therefore
  never reaches `applyFloodAssetExposure`. Test-only/armed and natural floods
  are two different hazards.
- Impact: an agent planning around a flood sees a 3-day trafficability block
  from the catalog while the calibration claims 14-21 zero-trafficability days;
  the armed path it can stage for free shows the calibrated number but settles nothing.
- Fix: resolve duration in one helper used by both constructions, e.g. in the
  rolled-event object use
  `definition.id === 'flood' ? majorFloodDurationTicks(PHASES_PER_DAY) : definition.duration_ticks`
  (the branch `armCatalogEvent` already has), and run armed events through the
  same incident/exposure handoff (or reject armed floods). Wire or delete
  `lowlandYieldLoss`.

#### H2 (prior). The water-ops replant seam is dead

- **Status: Still present.**
- Evidence: `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`
  (lines ~844-859) is called only by `#replantFieldWorkOrderAlias` (lines
  ~861-877); grep over `src/` finds no other caller, and `replant` is not in
  `WATER_OPS_ACTIONS` (`src/farmbench/tools/registry/water-operations.ts` lines
  ~34-44). The prompt's caveat is verified.
- Secondary bug in the dead path: `applyReplantFieldCompletion` compares
  `fieldId` with the *first* failed field, and then calls
  `applyPlaybookAssetEffect('replant_squeeze','replant_field')`, which itself
  replants the *first* failed field. Any other failed field returns
  `NO_FAILED_STAND` even though it is failed.
- Impact: a documented flood-recovery path does nothing; the working paths are
  `plant_field replant:true` (with `REPLANT_REQUIRED` economics) and the
  `replant_squeeze` playbook.
- Fix: register `replantFieldWorkOrderAlias` as a `manage_water_ops` action with
  its `NO_FAILED_STAND` code and make it field-exact, or delete both functions
  and point docs at `plant_field replant:true`.

### Medium

#### M1 (prior). Flood playbook writes unbounded protection flags, bypassing the bounded authority

- **Status: Still present.**
- Evidence: `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
  sets `floodSafe: true` on every machine (lines ~257-267) and
  `floodProtected: true` on every structure (lines ~268-276) with no ids and no
  horizon stamps. The bounded writer is
  `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood`
  (lines ~1670-1735), exposed by `protect_flood_assets`
  (`src/farmbench/tools/registry/infrastructure.ts` lines ~842-951) with id
  validation and `floodProtectedThroughDay`/`floodProtectedYearIndex`.
- Extra seam found this pass: `applyFloodAssetExposure` (lines ~1742-1889)
  treats `floodSafe`/`floodProtected` as live protection on the next exposure
  night and strips the horizon stamps without ever reading
  `floodProtectedThroughDay`/`floodProtectedYearIndex`. So even the "bounded"
  writer's horizon is metadata, not a gate.
- Extra reachability: `open_incident` is a public tool with no flood gate, so
  an agent can open a flood incident on a dry day and buy `move_machinery` +
  `sandbag` for 6,000c to protect every asset (the w9 test even pins "sets
  floodSafe on every machine").
- Impact: two authorities for one flag; one is unbounded, unvalidated and
  farm-wide, and the declared horizon is ignored by settlement.
- Fix: make `applyPlaybookAssetEffect` call
  `protectAssetsFromFlood(state, targetIds, horizonDay)` with the incident's
  targeted assets, drop the inline maps, and gate protection in
  `applyFloodAssetExposure` on `floodProtectedYearIndex === clock.yearIndex &&
  clock.day <= floodProtectedThroughDay`.

#### M2 (prior). Power-outage playbook attests cold-store capability

- **Status: Still present; impact corrected.**
- Evidence: `applyPlaybookAssetEffect` for `power_outage`/`check_cold_chain`
  sets `coldStore: true` on every structure
  (`src/farmbench/engine/emergency-response.ts` lines ~277-285). No milk or
  flower cooler check reads `coldStore` in current `src/` (grep: only
  `infrastructure-assets.ts` flood exposure and `observe-views.ts` projection
  read it), so the previous report's "opens cold-chain gates" claim is not
  reproducible. What it does do: `coldStore === true` halves flood damage
  (`COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5`, `infrastructure-assets.ts` lines
  ~131, 1820-1826), and the flag is published as a structure capability.
- Impact: one playbook action grants a farm-wide, caller-attested capability
  flag with a settlement benefit, with no equipment truth.
- Fix: derive cold-store capability from structure kind/installed cooler
  assets, or make `check_cold_chain` a read-only check that reports which
  structures actually have cooling.

#### M3 (prior). Instant drown kill, uncalibrated thresholds

- **Status: Still present.**
- Evidence: `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  (lines ~208-219) kills an emergence/vegetative stand on the first tick with
  `wfps >= DROWN_WFPS (0.75)`, `pondDepthMm >= DROWN_POND_MM (10)` or any active
  flood. There is no duration accumulator or graded loss. `DROWN_WFPS` equals
  `TRAFFICABILITY_MAX_WFPS` (0.75, `soil.ts` line ~412), so "too wet to drive"
  and "lethal to seedlings" share one boundary by construction.
- Impact: one quarter-day of ponding kills a stand; a 3-day flood kills every
  young stand on any field, and no playbook action prevents it.
- Fix: require consecutive exposure (a persisted `pondedTicks` counter) or
  convert the kill to graded stand loss over days, and calibrate
  `DROWN_WFPS`/`DROWN_POND_MM` against a published ponding-tolerance table.

#### N1 (new). Tiled-field pond depth is structurally zero

- **Status: New.**
- Evidence: every production tile install leaves `wetSpotFraction: 0`
  (`src/farmbench/tools/registry/field-work.ts` lines ~1422-1448 explicitly
  ignores caller `wetSpotFraction`/`waterwayFraction`/design fields and
  defaults to 0; `src/farmbench/engine/coop-system.ts#contractorTileInstallEffect`
  lines ~917-926 does the same). `pondDepthMmForField`
  (`src/farmbench/engine/tile-drainage.ts` lines ~276-287) goes through
  `wetSpotPondingDays`, which returns 0 whenever `wetSpotFraction <= 0` (line
  ~346). So on every tiled field the persisted pond depth is always 0 and the
  drown gate's ponding channel is dead there. The committed test
  `tests/unit/engine/enh-slice-27b.test.ts` (lines ~379-381) says exactly this:
  "A non-zero wet-spot fraction is what makes ponding ... observable; with none
  the pond depth is always zero", and constructs 0.25 itself.
- Related same-root defects: `waterwayFraction` is also always 0, so
  `waterwayConveyanceShare` is 0 and `waterwaySedimentLossForField` always
  prices full exposure; the Night writer
  (`src/farmbench/engine/automation.ts#advanceDrainageNight` lines ~357-380)
  passes the tile design coefficient as `infiltrationMmPerDay` to
  `pondDepthMmForField`, which is a drainage rate, not an infiltration rate.
- Impact: the "wet spots" concept never exists in a real run; the ponding
  readout on tiled fields is a constant 0, and one of the two writers of the
  persisted value uses a different formula from the settlement writer.
- Fix: set a bounded, seeded wet-spot fraction and a waterway fraction at
  install (or honor validated caller values inside `[0, 1]`), pass the real
  soil infiltration capacity to the Night curve, and either feed the persisted
  depth back into settlement (N7) or document it as display-only.

#### N2 (new). Flood hazard is decoupled from rainfall, and its magnitude band is display-only

- **Status: New.**
- Evidence: a flood is rolled purely from the seeded event draw
  (`src/farmbench/engine/events.ts#createEventSystem` lines ~790-814), with no
  precipitation, ponding or WFPS condition, even though the catalog entry says
  `"trigger": "weather"` (`events.json` flood block). `EVENT_MAGNITUDES.flood`
  `{low: 0.65, high: 1.25}` (`src/farmbench/engine/events-breadth.ts` lines
  ~15-52) reaches only `summarizeEventBreadth` (lines ~167-191, display), while
  flood settlement uses fixed values: `eventSeverityMagnitude` = 1 for
  severity `high`, asset exposure 15% (`MAX_FLOOD_EXPOSURE_DAMAGE_PCT`), and a
  flat `0.7` crop-quality multiplier (`src/farmbench/engine/agronomy.ts` line
  ~1849).
- Impact: a "flash flood" can fire on dry ground with zero ponding and still
  block all field work and drown young stands; `get_events` shows magnitude
  0.95 while damage does not use it. An agent cannot infer flood risk from
  rain, pond depth or forecast.
- Fix: either couple flood triggering to accumulated rain / pond depth (e.g.
  require `pondDepthMm >= threshold` or a 48 h rain total), or rename it to a
  non-weather hazard and say so in the catalog; feed `eventMagnitude` into the
  flood quality and exposure factors instead of fixed constants.

#### N3 (new). Flood playbook `pump` is a paid no-op, and no field-pumping tool exists

- **Status: New.**
- Evidence: `applyPlaybookAssetEffect`
  (`src/farmbench/engine/emergency-response.ts` lines ~191-287) has branches
  for flood `move_machinery` and `sandbag`, but none for `pump` (3,000c); it
  returns the state unchanged. No `manage_water_ops`, infrastructure or field
  tool pumps water off a field (grep: only generator/irrigation pump assets).
  Its only effect is that the action record raises the incident containment
  fraction, which discounts unmitigated loss
  (`advanceIncidentsNight`, lines ~687-690).
- Impact: the label promises physical relief ("Pump standing water") that
  never touches pond depth, the flood event or the drainage record; an agent
  pays 3,000c expecting the flood to shorten and it does not.
- Fix: wire `pump` to a real bounded effect - lower the field's persisted pond
  depth / add drainage for the incident's duration, or shorten the flood
  event by one phase - or relabel it as loss-containment and remove the
  physical promise.

#### N4 (new). Tile drainage is bypassed while a flood is active, and nothing shortens a flood

- **Status: New.**
- Evidence: `src/farmbench/engine/agronomy.ts` lines ~1468-1472 gate
  `trafficable` as `!floodActive && (soilTrafficable || trafficOverride)`, so
  `tileReopensField` (lines ~1458-1467) is never consulted during an active
  flood, even for a field whose tile would drain it. The event registry exposes
  only read/arm tools (`src/farmbench/tools/registry/events.ts`), so there is
  no action that ends or shortens a flood, and the playbook actions do not
  either (N3).
- Impact: the lens's central promise - "relies on tile drainage to reopen
  fields" during flood recovery - is false while the flood lasts. Tile pays off
  only for ordinary wetness, never for the flood that triggers the incident.
- Fix: let drainage relieve the flood block when the field's tile is intact and
  the persisted pond depth clears a threshold (e.g. bypass `floodActive` only
  for fields with `tileReopensField` true and `pondDepthMm` below a band), or
  publish explicitly that a flood is a hard no-work window.

#### N5 (new). A drowned stand gets no alert and no drown-specific replant advice

- **Status: New.**
- Evidence: when a stand dies, `src/farmbench/engine/agronomy.ts` (lines
  ~1922-1935) sets `stage: 'failed'`, `deathCause` and `dailyQuality: 0` but
  pushes no notice. The replant alert set (`observe-alerts.ts` lines
  ~1296-1325) keys on `replantRecommended`, crust loss and population - not
  death. `get_replant_advice` (`observability.ts` lines ~2773-2804) has a
  cause-specific `hailReplantRecommended` but no drown equivalent, and
  `replantRecommended` is only set by the population/crust path
  (`agronomy.ts` line ~1972), so a drowned failed stand usually reports
  `replantRecommended: false`.
- Impact: after a flood kills a stand, nothing pushes "replant or write off" to
  the agent; it must independently inspect every field's stand stage. In a
  many-field season that is exactly the kind of miss the benchmark punishes.
- Fix: emit a `CROP_STAND_FAILED` alert with `deathCause` and enabling tool
  `get_replant_advice`/`plant_field`, and add
  `drownReplantRecommended` (or a generic `failedStandReplantRecommended`) to
  the advice and field views.

#### N6 (new). A Night-onset flood damages assets before any playbook response is possible

- **Status: New.**
- Evidence: incidents auto-open and `applyFloodAssetExposure` runs in the same
  `createEventSystem` invocation (`events.ts` lines ~1102-1143 then
  ~1203-1224) whenever the phase is Night. `respond_to_incident` and
  `protect_flood_assets` are `phase: 'M/A/E'`
  (`src/farmbench/tools/registry/emergency-response.ts` line ~50,
  `infrastructure.ts` line ~848), so neither can be called at Night. A flood
  whose seeded onset is the Night phase therefore exposes assets immediately,
  before the agent can act. The 7-day staged warning points at `scout_field`
  because `eventEnablingTool` takes the first affected system
  (`agronomy`) from the map (`events.ts` lines ~102-122), not at
  `protect_flood_assets` or `respond_to_incident`.
- Impact: one in four flood onsets (night phase) is unrespondable in the tick
  that charges damage, and the warning that could have prompted pre-protection
  names the wrong tool.
- Fix: point the flood warning at `protect_flood_assets` (the only preventive
  action), allow `respond_to_incident` at Night, or defer the first
  `applyFloodAssetExposure` to the first Night after the agent has had a
  response phase.

### Low

#### L1 (prior). Trafficability ignores pond depth

- **Status: Still present (broadened).**
- Evidence: `src/farmbench/engine/tile-drainage.ts#tileReopensField` (lines
  ~388-429) decides from water content, field capacity, temperature and tile
  gain; it never reads `field.pondDepthMm` even though the field record carries
  it (lines ~54-55). `src/farmbench/engine/soil.ts#isTrafficable` /
  `#soilTrafficabilityReason` (lines ~465-476, 684-686) likewise test only
  frozen / available water / WFPS, while the drown gate does include
  `pondDepthMm`-inflated WFPS (`agronomy.ts` lines ~1597-1601, 1892). So a
  field can be "trafficable" with standing water that the kill gate counts.
- Fix: pass a pond-depth threshold into both trafficability paths
  (`pondDepthMm < POND_TRAFFIC_THRESHOLD_MM`), and use the same pond input in
  `isTrafficable` and the kill gate so one field cannot be simultaneously
  workable and drowning.

#### N7 (new). Ponded water is not carried across ticks; persisted pond depth is observation-only

- **Status: New.**
- Evidence: `src/farmbench/engine/soil.ts#updateSoilWithFlux` accepts
  `pondedWaterMm` (lines ~530, 575-589) and `pondingMmFromRunoff` is documented
  as "ponding carried into the next event" (lines ~385-397), but grep finds no
  production caller that passes `pondedWaterMm`; agronomy calls only pass
  `precipMm`, `et0Mm`, `airTempC`, `hours`, `drainageRetentionFactor` and
  `tileDrainageMm` (`agronomy-field-weather.ts` lines ~319-326). The persisted
  `drainage.pondDepthMm` is read only by observation projections
  (`observe-views.ts`, `get_drainage_risk`), never by `updateSoilWithFlux` or
  `tileReopensField`.
- Impact: surface ponding is recomputed from scratch each tick, so the
  persisted depth cannot influence the next tick's infiltration, WFPS or
  trafficability - persisting it did not make it settle.
- Fix: feed last tick's remaining pond depth back as `pondedWaterMm` on the next
  agronomy call (bounded), or delete the carry-over parameter and the
  "carried into the next event" comment.

#### N8 (new). The two drainage readouts disagree

- **Status: New.**
- Evidence: `get_drainage_status`
  (`src/farmbench/tools/registry/infrastructure.ts` lines ~956-1038) omits the
  persisted `pondDepthMm` and wet-spot fraction, lists only fields that already
  have a drainage record, and quotes a storm blowout probability from
  `stormTileBlowoutProbability` with wind (lines ~1011-1028).
  `get_drainage_risk` (`observability.ts` lines ~2449-2516) includes pond depth
  but quotes `blowoutProbabilityForField` without `storm` (base
  `tileBlowoutProbability`, lines ~2470-2473). Same field, same day, different
  blowout odds and different pond fields.
- Impact: an agent comparing the two orientation tools gets two answers; the
  field status also falls back to `(wfps - 0.85) * 10` for pond depth when none
  is persisted (`observe-views.ts` lines ~3523-3532), a different proxy from the
  settlement's `pondingMmFromRunoff`.
- Fix: one drainage projection shared by both tools, always including
  `pondDepthMm`, `wetSpotFraction` and the same blowout formula.

#### N9 (new). Incident `deadlineTick`/`respondedByTick` are write-only fields

- **Status: New.**
- Evidence: `IncidentState.deadlineTick` and `respondedByTick`
  (`src/farmbench/engine/emergency-response.ts` lines ~323-324) are written from
  the event descriptor (`events.ts` line ~1126) and echoed in tool data (lines
  ~556-563), but no settlement reads them: `respondToIncident` never checks
  `deadlineTick`, and `advanceIncidentsNight` (lines ~622-734) drives the loss
  clock from `openedDay + profile.deadlineDays`.
- Impact: the flood incident's event-derived deadline (the flood expiry) is
  decorative; a flood that starts near the end of a year or a long campaign
  flood has an incident deadline unrelated to the event the agent sees.
- Fix: either use `deadlineTick` as the loss/escalation deadline (falling back
  to the playbook days), or drop the fields and publish only the playbook
  deadline.

#### N10 (new). Zoned stands miss the whole-field flood quality penalty

- **Status: New.**
- Evidence: the whole-field path applies `(floodActive ? 0.7 : 1)` to physical
  quality (`agronomy.ts` line ~1849). The zone path calls `advanceAllZones`
  without a `quality` input (lines ~2123-2169), so `physicalQuality` defaults to
  1 (`crop-zones.ts` lines ~800-815). Zone kill gates do receive
  `floodActive`/`pondDepthMm`, so death is shared but the 30% quality haircut is
  not.
- Impact: a zoned field loses less yield to the same flood than an unzoned
  field, purely from the representation.
- Fix: pass the settled field quality channels (including the flood factor)
  into `advanceAllZones`, or apply the flood haircut once at the zone
  aggregate level.

#### N11 (new). `crops.md` says GDD stops on a non-trafficable field; the code does not gate GDD

- **Status: New.**
- Evidence: `lat.md/crops.md` line 48 states "GDD accrues only while the
  seedbed is trafficable and the thermal gate is open". In
  `src/farmbench/engine/agronomy.ts#quarterlyCropGdd` (lines ~1164-1226) there
  is no trafficability input; `agronomy.ts` computes `cropGdd` before it even
  derives `trafficable` (lines ~1376-1392 vs 1468-1472). A flood-blocked field
  keeps accruing GDD.
- Impact: the documented flood-injury model (lost growing days) is not what the
  engine does; an agent reasoning from the docs will misjudge flood damage.
- Fix: either gate GDD on `trafficable` (as documented) or correct the doc to
  say that GDD continues and only quality/kill gates price the flood.

## Checked and working

- Prolonged rain raises soil water and can pond: `updateSoilWithFlux` computes
  runoff from the infiltration cap and `pondingMmFromRunoff`, and
  `preDrainWaterFilledPoreSpace` includes ponded water in the same tick.
- A rolled flood event opens a real flood incident and exposes unprotected
  assets (`tests/unit/engine/event-cycle-integration.test.ts` lines ~191-238,
  committed-artifact).
- Flood incidents are real: actions are charged to `repairs` behind
  `incidentResponseOnceKey`, containment is all-or-nothing, and missed
  deadlines post bounded `losses` charges behind `incidentLossOnceKey`
  (emergency-response.ts lines ~443-734).
- Tile drainage really removes soil water through the sole writer
  (`updateSoilWithFlux`), lowers waterlogging stress through
  `drainedWaterloggingFactor`, and reopens fields outside flood events through
  `tileReopensField` (source-verified).
- `protect_flood_assets` is a registered, id-validating, priced mitigation with
  a horizon stamp, and `applyFloodAssetExposure` consumes protection once per
  event id rather than per night.
- `EVENT_MAGNITUDES.flood` exists and is reachable in `get_events_summary`
  (display-only; see N2).
