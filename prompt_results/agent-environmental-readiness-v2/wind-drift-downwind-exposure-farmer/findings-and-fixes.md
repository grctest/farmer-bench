# Findings and fixes - wind drift (re-audit)

Environment: `/workspace/farmer-bench`, seed-1 static audit, 365-day lens.
Evidence labels follow the folder convention: **source-verified** (read in
current `src/`), **committed-artifact**, **runtime-probed**, **historical**.
No runtime probe was run in this pass: no `bun test`, no `bun run check`, no
season simulation, no provider. Every statement below is source-verified
unless labelled otherwise.

## Resolved since the previous audit

No previous finding is fully resolved. The parts that did move:

- **M1 (duplication half) resolved**: `src/farmbench/engine/community.ts#sprayDriftDecision`
  now delegates to `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`
  instead of owning a second implementation (community.ts lines 1037-1052).
  The tolerance split survives as WD-M1.
- **M3 (visibility half) partly resolved**: a dedicated `get_drift_risk` tool
  (community order 91, community.ts lines 1901-1971) and a per-field
  `driftGeometry` readout (observe-views.ts lines 797-864, 1036-1038) now
  publish wind, setback, deposition and risk. The spray-order preview still
  does not (WD-M3).
- **One named unit conversion exists**: `MPH_PER_MS` / `windMphFromMs`
  (application-constraints.ts lines 20-27) are used by events.ts lines 563-570.
  Two literal duplicates remain (WD-L4).

### Prior finding status against current code

| Prior | Status | Evidence |
|---|---|---|
| M1 label gate and community decision use different curves/tolerances | **Partially resolved** | Delegation exists (community.ts 1037-1052), but `SPRAY_DRIFT_RISK_TOLERANCE = 0.25` (community.ts 1033) still differs from `DRIFT_RISK_TOLERANCE = 0.35` (application-constraints.ts 29), and `driftOffTarget` is still binary (461-467). |
| M2 setback is direction-blind | **Still present** | `driftSetbackDistanceM` still takes only `baseBufferM` and `windMs` (weather.ts 1685-1696); no bearing enters it. |
| M3 no pre-spray exposure readout | **Partially resolved** | `get_drift_risk` and `driftGeometry` exist, but `createSprayWorkOrder` success data has no risk/deposition/neighbour (registry-work-orders.ts 2317-2346). |
| L1 hard 2 km deposition horizon | **Still present** | `maxDistanceM = Math.max(distance, input.maxDistanceM ?? 2_000)` (weather.ts 1675-1676) still zeroes direct callers past 2 km. |
| L2 setback coefficient uncalibrated | **Still present** | `* 6` at weather.ts 1695 has no `PROVISIONAL_REGISTER` entry. |

## Open findings

Counts: 3 High, 9 Medium, 7 Low.

### High

#### WD-H1 - Wind direction is "from" in community risk and one label helper, but "toward" everywhere else

- **Evidence (source-verified)**: `DailyWeather.windDirectionDeg` is documented
  as "Direction the wind blows toward, degrees clockwise from north"
  (weather.ts 112-113). `driftDepositionFactor` aligns the target bearing with
  that same value (weather.ts 1670), and `crop-operations.ts` 1044-1048 places
  its downwind target at `sin/cos(windDirectionDeg)`. `bees.ts` 244-249 and
  `hailSwathForDay` (weather.ts 1599-1604) do the same. But
  `driftComplaintRisk` computes `downwindDeg = (windDirectionDeg + 180) % 360`
  (community.ts 994-995), and `windTowardSensitiveFromBearing` computes
  `downwind = (windDirectionDeg + 180) % 360` (application-constraints.ts
  79-80). `work-order-label-checks.ts` 133-143 and 384-390 instead compare the
  neighbour bearing directly with `windDirectionDeg` (correct under the
  documented convention). For an east wind (90) and east neighbour (90):
  deposition = 1 directional, label check = toward, community risk alignment =
  `cos(180°)` clamped to 0, observation `windTowardSensitive` = false.
- **Impact**: `spray_field`'s hard hold (field-work.ts 392-402) and
  `get_drift_risk` hold/false-release on the upwind neighbour while the real
  downwind neighbour can be released. In the default strict label policy the
  binary gate still blocks a truly downwind spray, so the visible symptom is
  false holds and contradictory readouts; in `labelPolicy: standard` the
  inverted continuous gate is the only hold. The same inversion pads the
  complaint probability with the wrong neighbour's risk
  (crop-interventions.ts 397-424) and is published in `driftGeometry`
  (observe-views.ts 856-861).
- **Fix**: add one published `downwindBearingDeg(windDirectionDeg)` helper
  (identity under the documented convention) and use it in
  `driftComplaintRisk` and `windTowardSensitiveFromBearing`; delete the
  `+ 180`. Pin it with a test: east wind + east neighbour => risk > 0 and
  `windTowardSensitive: true`; west neighbour => both zero/false. If the team
  instead intends meteorological "from", the doc comment, `driftDepositionFactor`,
  `hailSwathForDay`, `bees.ts` and `crop-operations.ts` target placement must
  flip together (five call sites versus two).

#### WD-H2 - Caller `bufferM` replaces the hard label setback and becomes the settlement exposure base

- **Evidence (source-verified)**: `sprayLegalContextWithBuffer` maps caller
  `bufferM`/`buffer_m`/`buffer` into `legal.bufferM` (work-order-planning.ts
  455-466, 536). `ZoneSprayLegalContext.bufferM` is documented as "Required
  zone/ticket setback; overrides the product label's buffer"
  (work-order-label-checks.ts 304-305), and both block checkers spread it over
  the label: `{ bufferM: input.legal.bufferM }` (work-order-label-checks.ts
  429-432; same pattern in the zone path). `bufferMet` then compares the
  neighbour distance against that caller value (application-constraints.ts
  331-344). The same value is persisted as the spray ticket buffer
  (spray-ticket-terms.ts 534-558, 580) and becomes `baseBufferM` for the
  wind-widened setback in settlement (`sprayPassGeometry`, crop-interventions.ts
  264-285, 362-366). `bufferM` is declared on `spray_field`'s provider schema
  (input-schema-fallbacks.json).
- **Impact**: `bufferM: 0` clears the `BUFFER` hard block even when the
  neighbour is inside the label setback, and shrinks the settlement buffer to
  only the wind term. An agent that passes "planned buffer 0" gets a weaker
  label gate and weaker complaint exposure than an agent that omits the field.
- **Fix**: in `sprayLegalContextWithBuffer`, never let the caller lower the
  label floor: resolve the product label and return
  `bufferM: Math.max(label.bufferM, callerBufferM)` (or rename the caller key
  to `extraBufferM` and add it to the label buffer). In
  `sprayPassGeometry`, use the product label buffer, not the ticket buffer, as
  the exposure base. Test: `bufferM: 0` cannot clear a `BUFFER` block and
  cannot reduce settlement exposure below the label-buffer case.

#### WD-H3 - Wind-widened setback zeroes deposition inside it, so the nearest neighbours lose exposure exactly when wind rises

- **Evidence (source-verified)**: `driftDepositionFactor` returns 0 when
  `distance <= bufferM` (weather.ts 1667). `driftSetbackDistanceM` grows with
  wind: `baseBufferM + max(0, windMs - 5) * 6` (weather.ts 1695). Complaint
  settlement feeds it into `sprayPassGeometry.bufferM` (crop-interventions.ts
  279-282) and skips the neighbour when the factor is at or below the floor
  (crop-interventions.ts 388-389). Bee exposure does the same with a 30 m base
  (bees.ts 224-227, 250-256). At label buffer 100 m and wind 12 m/s the buffer
  is 142 m, so a 120 m neighbour gets zero exposure while a 150 m neighbour is
  charged; at wind 15 m/s a `spray_adjacent` hive at 90 m gets zero (bees.ts
  196-200). The wind-widened buffer is therefore an exposure *eraser*, not a
  safety margin.
- **Impact**: The complaint and bee-exposure curves are non-monotone in wind
  for the closest neighbours, the exact receptors the lens cares about. A
  legal spray just outside the label buffer can be treated as harmless because
  the wind is strong.
- **Fix**: do not use the buffer as the inner cutoff of an exposure curve.
  Either keep `bufferM` as a separate legality signal, or floor the target
  distance at the buffer for the decay term while keeping the directional and
  wind terms, so exposure is non-increasing in distance and non-decreasing in
  wind. In `sprayPassGeometry` pass the label buffer (plus an optional extra),
  not the wind-widened setback; in `beeDriftExposureFactor` use a fixed
  standoff floor. Test: with one neighbour 120 m away, wind 5 vs 15 must not
  lower the exposure.

### Medium

#### WD-M1 - One hazard, two tolerances: `get_drift_risk` holds at 0.25 while `spray_field` holds at 0.35

- **Evidence (source-verified)**: `SPRAY_DRIFT_RISK_TOLERANCE = 0.25`
  (community.ts 1033) is used by `get_drift_risk` (community.ts 1953);
  `DRIFT_RISK_TOLERANCE = 0.35` (application-constraints.ts 29) is the default
  for `sprayDriftDecision` (40-66) used by `spray_field` (field-work.ts 392-402)
  and by `sprayStop` in observation (observe-views.ts 3721-3730). At risk 0.30
  the advisory says HOLD and the gate proceeds. The gate also omits the
  planned `bufferM` that `get_drift_risk` prices (field-work.ts 392-402 versus
  community.ts 1935-1940).
- **Impact**: The agent gets opposite verdicts from two public readouts of the
  same hazard, and a buffer planned in one is invisible to the other.
- **Fix**: use one tolerance constant for both paths (or return both
  `advisory` and `gate` verdicts, explicitly labelled, from
  `get_drift_risk`), and pass the planned buffer into the `spray_field` gate:
  `driftComplaintRisk(state, weather, cropId, numberArg(input, 'bufferM', 0))`.

#### WD-M2 - The enforced setback is the fixed label buffer; `driftSetbackDistanceM` is direction-blind and never a gate

- **Evidence (source-verified)**: `bufferMet` is checked against
  `label.bufferM` in `checkApplicationLabel` (application-constraints.ts 519-534,
  331-344), and the wind-widened setback is used only for deposition geometry
  (crop-interventions.ts 279-282), bee standoff (bees.ts 224-227) and the
  observation readout (observe-views.ts 821-824). `driftComplaintRisk` never calls
  it. `driftSetbackDistanceM` takes no bearing (weather.ts 1685-1696).
- **Impact**: The lens question "does setback scale from wind speed and
  direction rather than a fixed label number?" is answered no for the gate: a
  20 m/s wind does not widen the required setback, and the wind-widened number
  is direction-blind even in readouts.
- **Fix**: in the booking/activation paths, require
  `max(label.bufferM, driftSetbackDistanceDirectionalM({baseBufferM, windMs,
  bearingToSensitiveDeg, windDirectionDeg}))`, with the directional term
  `max(0, cos(alignment)) * windMs * coefficient` built on the WD-H1 bearing
  helper. Keep the label buffer as the floor.

#### WD-M3 - The spray order preview/dry run still carries no drift risk, neighbour or deposition estimate

- **Evidence (source-verified)**: the successful `createSprayWorkOrder` return
  (registry-work-orders.ts 2317-2346) publishes `warnings`,
  `standingMultiplier`, `pollinatorNoticeActive` and zone notices, but no drift
  risk, tolerance, deposition, nearest neighbour or setback. `spray_field`
  accepts `dry_run` through `DRY_RUN_DOMAINS` (input-schema-fallbacks.ts
  327-340), so the preview has the same gap. The risk number is only visible
  through the separate `get_drift_risk` tool, and in `sprayStop` only when the
  decision is already HOLD (observe-views.ts 3754-3763).
- **Impact**: An agent cannot price a planned pass (or compare two fields)
  before committing; the hold appears only after it has chosen field and
  product.
- **Fix**: add to the success/dry-run data:
  `drift: { risk, tolerance, decision, depositionFactor, nearestTargetId,
  distanceKm, setbackM, enablingTool: 'get_drift_risk' }`, computed from the
  same geometry as settlement.

#### WD-M4 - `get_drift_risk` cannot accept `cropId`/`bufferM`, and advertises an unread `distanceToSensitiveM`

- **Evidence (source-verified)**: the handler reads `cropId`/`crop`,
  `fieldId`/`field_id`, `windMs`, `windDirectionDeg` and `bufferM`
  (community.ts 1914-1925). Its generated provider key list is
  `["action","distanceToSensitiveM","fieldId","field_id","windDirectionDeg","windMs"]`
  (input-schema-fallbacks.json, `get_drift_risk`): `cropId` and `bufferM` are
  unreachable for native callers, while `distanceToSensitiveM` is declared and
  never read (and never echoed). `fieldId` only feeds `waterSetback`
  (community.ts 1961-1964), not the drift risk.
- **Impact**: The description tells the agent to pass `cropId` and `bufferM` to
  get the crop-specific and mitigated risk, but the tool surface cannot carry
  them; an unread distance key invites a false belief that it shaped the risk.
- **Fix**: add `cropId`, `crop`, `bufferM`, `buffer_m` to the tool's recorded key
  surface (a `COMMUNITY_COUNTERPARTY_ARG_KEYS`-style map or
  `TOOL_ARG_KEYS_BY_NAME`), remove `distanceToSensitiveM` or honour it in the
  geometry, and either use `fieldId` in the risk or drop it from the
  description.

#### WD-M5 - The pre-spray hold is field-blind while settlement is field-geometric

- **Evidence (source-verified)**: `driftComplaintRisk` takes only neighbours
  and weather (community.ts 981-1029); it never takes a field or a source
  location. `spray_field` calls it without a field (field-work.ts 392-402), and
  `get_drift_risk` does the same (community.ts 1935-1940). Settlement computes
  `sourceM` from the sprayed field and places each neighbour at
  `sourceM + bearing * distance` (crop-interventions.ts 358-388). The
  observation's `nearestSensitiveNeighbour` also excludes crop-matched farm
  neighbours that settlement includes (community.ts 1148-1166 versus
  `neighbourIsDriftExposed` 892-911).
- **Impact**: Every field gets the same hold/risk, even though the settlement
  geometry differs per field; the readout can name no nearest target while a
  farm neighbour is charged.
- **Fix**: give `driftComplaintRisk` the sprayed field (or its `FieldLocation`)
  and compute the alignment from the field-to-neighbour vector; reuse
  `neighbourIsDriftExposed` in the nearest-target readout so both paths select
  the same neighbours.

#### WD-M6 - Wind has two authorities: regime-aware reads versus raw `dailyWeather` in gates and settlement

- **Evidence (source-verified)**: `weatherForStateRead` applies climate-regime
  wind multipliers (`REGIME_SOLAR_WIND`, weather.ts 2170-2182) and storm gust
  (weather.ts 2052-2097). Observation and forecast read through that path
  (observe-views.ts 4494-4507). But the `spray_field` gate (field-work.ts 391),
  `get_drift_risk` (community.ts 1913), label checks
  (`sprayDecisionWeather` -> `fieldWeather(dailyWeather(...))`,
  crop-operations.ts 848-860) and settlement (`sprayPassGeometry`,
  crop-interventions.ts 270-275) call raw `dailyWeather`, which has no regime
  multiplier, no year index and no storm gust. Wet/cool regimes raise wind by
  20%/15%; heat lowers it by 10%.
- **Impact**: The wind the agent reads can differ from the wind that holds or charges it, by up to 20%, and forecasts (raw) also disagree with the observation (regime-aware).
- **Fix**: resolve one day-weather record per tick through `weatherForStateRead`
  (or persist it on state) and pass it to every drift caller; make
  `forecastWeather` use the same regime-resolved truth. Test under a wet
  regime that the observed wind equals the gate wind.

#### WD-M7 - The continuous hold runs only on `spray_field` booking; activation and contractor spray skip it

- **Evidence (source-verified)**: the hold is in the `spray_field` entry
  (field-work.ts 382-416). `activate_work_order` re-runs only
  `checkStandardSprayBlocks` (registry-work-order-activation.ts 694-728), not
  `sprayDriftDecision`. The `hire_contractor` spray branch also runs only the
  label block and then settles `applySprayWorkOrder` immediately
  (hire-contractor.ts 1092-1168). Settlement uses completion-day weather
  (crop-interventions.ts 354-366).
- **Impact**: A pass booked on a calm day can activate or complete on a windy
  day with no hold; a contractor spray bypasses the continuous gate entirely,
  and the complaint still settles.
- **Fix**: recompute `sprayDriftDecision` at activation and in the contractor
  spray branch, returning the same `DRIFT_RISK_EXCEEDED` payload; snapshot the
  booking-day risk on the order so the two moments are auditable.

#### WD-M8 - `get_spray_stop_status` has no drift readout and unreachable `completionDay` arguments; drift enabling-tool hints point at work windows

- **Evidence (source-verified)**: the handler reads `fieldId`,
  `stopRule`, `completionDay`/`completion_day` (observability.ts 2824-2864),
  but the generated key list is
  `["action","fieldId","field_id","stopRule","stop_rule"]` (input-schema-fallbacks.json),
  so `completionDay` cannot be sent. The tool publishes work-window and
  stop-rule breach only - no wind, deposition, setback or drift risk - yet the
  observation's spray-label readout names it as the enabling tool
  (observe.ts 454) and the `driftGeometry` readout names
  `manage_work_windows` (observe-views.ts 862).
- **Impact**: An agent sent to the enabling tool for spray legality finds no
  drift number, and the one drift-specific tool (`get_drift_risk`) is never
  named by the readouts that need it.
- **Fix**: add the drift block (risk, tolerance, decision, deposition, nearest
  target, setback, `windTowardSensitive`) to `get_spray_stop_status`, add
  `completionDay`/`completion_day` to its provider keys or drop them from the
  handler, and point `driftGeometry`/`sprayStop` holds at `get_drift_risk`.

#### WD-M9 - Drift consequences are thin by default: no cash fine, opt-in spray standing pricing, $4 per standing point

- **Evidence (source-verified)**: a spray complaint only calls
  `recordDriftComplaint` (crop-interventions.ts 414-424), which docks standing
  (community.ts 1104-1145). Standing is priced into NAV at
  `STANDING_CENTS_PER_POINT = 400` (scoring.ts 411-414, 629-652), so a
  minimum-band complaint is about -$24 to -$72 NAV. Neighbour trade prices use
  the 0.95-1.05 standing multiplier (registry/community.ts 177-186, 1030-1036).
  The spray-bill standing multiplier is behind `sprayStandingPricingEnabled`,
  default off (run-config.ts 336-339; registry-work-orders.ts 831-837). There is
  no direct cash fine on a complaint.
- **Impact**: If the agent never trades with that neighbour, a complaint is a
  small book hit; the wind-timing edge is weakly rewarded relative to the
  effort of reading wind. This cannot be quantified without a season run.
- **Fix**: price a complaint in cash or make the terms effect default-on
  (for example default `sprayStandingPricingEnabled` true, or attach the
  inspection fine/response cost to the filed complaint), and publish the
  NAV/terms effect on the complaint notice so the agent sees the cost.

### Low

#### WD-L1 - The 2 km default deposition horizon zeroes far targets in readouts while settlement halves (prior L1)

- **Evidence (source-verified)**: `maxDistance = Math.max(distance, maxDistanceM ?? 2_000)` and `1 - distance / maxDistance` (weather.ts 1675-1676) give exactly zero for every direct caller at distance > 2 km. Settlement passes `max(2_000, distance * 2)` (crop-interventions.ts 300), giving 0.5 decay at any distance. `driftGeometry` uses the default (observe-views.ts 830-847) and `beeDriftExposureFactor` uses the default (bees.ts 250-256).
- **Fix**: pick one tail. Either `maxDistance = input.maxDistanceM ?? 2_000` with a hard zero beyond it everywhere, or an exponential `exp(-distance / scale)` with no horizon. Test that observation and settlement return the same value for the same distance.

#### WD-L2 - The 6 m per m/s setback coefficient is unregistered (prior L2)

- **Evidence (source-verified)**: `Math.max(0, windMs - 5) * 6` (weather.ts 1695). `PROVISIONAL_REGISTER` has a spatial drift entry
  (`realism-drift-exposure-factor`, provisional.ts 595-603) but nothing for this coefficient.
- **Fix**: register `drift-setback-m-per-ms` (value "6 m per m/s above 5 m/s",
  owner weather, tolerance band, limitation "no retrieved validation of the wind-setback curve").

#### WD-L3 - Dead drift authorities: `complaintLikely` and `sprayDriftExposureFactor` have no production caller

- **Evidence (source-verified)**: `complaintLikely` (application-constraints.ts 470-480) appears only in public barrels and the API manifest. `sprayDriftExposureFactor` (1308-1323) has no caller at all, while its comment claims it "Feeds the seeded complaint roll in crop-interventions instead of duplicating it" - crop-interventions.ts actually uses `driftComplaintRisk` plus `driftDepositionFactor`.
- **Fix**: delete both (and their barrel/API entries), or wire the intended one and correct the comment so there is one drift exposure authority.

#### WD-L4 - The mph conversion literal is still duplicated beside `MPH_PER_MS`

- **Evidence (source-verified)**: `2.2369362920544` appears at
  work-order-label-checks.ts 100 and 354 and application-constraints.ts 810
  even though `MPH_PER_MS`/`windMphFromMs` exist (application-constraints.ts
  20-27).
- **Fix**: replace the three literals with `windMphFromMs(...)`/`MPH_PER_MS`.

#### WD-L5 - `spray_field` advertises `driftOverride` (and `cropId`) that no handler reads

- **Evidence (source-verified)**: the generated `spray_field` key list includes
  `driftOverride`/`drift_override` (input-schema-fallbacks.json; also
  input-schema-fallbacks.ts 845-846, 1442-1443). No handler reads either
  spelling: the `spray_field` entry (field-work.ts 382-464) and
  `createSprayWorkOrder` (registry-work-orders.ts 1952-2347) never touch it,
  and nothing echoes it in `ignoredArgs`. The ignored-argument report classifies
  it as honoured because the schema and the handler surface are both generated
  from the same JSON table (input-schema-fallbacks.ts 680-698; tool-validation.ts
  191-235), so the silent ignore is invisible to the policy.
- **Impact**: An agent that passes `driftOverride: true` to clear a drift hold
  sees no error and no effect.
- **Fix**: remove the key from the provider surface, or honour it in the drift
  gate with an audited consequence; add `AUDITED_TOOL_ARG_KEYS.spray_field`
  entries with disposition `unsupported` (driftOverride) or `echoed` (cropId)
  so the boundary rejects or reports it.

#### WD-L6 - `complaintChain` reports the default standing delta because the notice id and the complaint record id differ

- **Evidence (source-verified)**: the spray notice id is
  `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` (crop-interventions.ts 412), while
  the persisted record id is the `recordKey`
  `COMPLAINT-SPRAY-<neighbour>-<year>-<day>-<sequence>`
  (community.ts 1126-1131, 621-634). `complaintChain` looks records up by
  `notice.id` (community.ts 1445-1454), misses, and falls back to
  `record?.magnitude ?? 1` (1495), so it publishes the magnitude-1 delta rather
  than the real one.
- **Fix**: include the record id/key on the notice, or key `recordsById` by
  `recordKey`, so `standingDelta` uses the persisted magnitude.

#### WD-L7 - Drift readouts use a different field-location authority than settlement

- **Evidence (source-verified)**: `driftGeometryReadout` uses
  `publishedFieldWeatherForField(field).locationM` (observe-views.ts 802),
  which prefers the persisted microclimate location (weather.ts 954-988). Settlement's `sprayPassGeometry` uses `fieldLocationFromId(fieldId)`
  (crop-interventions.ts 283), and `crop-operations` efficacy does the same
  (1042). After `set_field_microclimate` the readout and the charge use different
  source points.
- **Fix**: use one location resolver in both (either always the persisted
  profile or always the id hash), and publish `explicit` so the agent knows which
  basis is in force.
