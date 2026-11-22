# Findings and fixes — flood waterlogging farmer

Severity-ranked findings from a source-verified audit of the flood-recovery operational loop. Every section-4 symbol was opened in source and its callers mapped; dispatcher registration, work-order settlement, night passes, tool fallback schemas, and the committed reference-year artifact were traced. The dedicated grep tool silently skipped EIO files, so a full-text scan (238 EIO-unreadable files) was cross-checked by directly reading every file cited below. Intended fixed-seed dispatcher/driver probes could not run because this environment injects `EIO`/`Input/output error` failures on most of `src/**` (even `package.json` reads fail under Python; `bun` is present only at `node_modules/.bin/bun` and `bun run farmbench --help` reports "Script not found"). No live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No `install_tile` tool and no starting drainage; canonical field has `drainage` undefined. A stale `install_tile` fallback-schema entry and a ghost `enablingTool` hint mask the gap. | 1, 3, 6 |
| F-02 | **Critical** | `dailyTileDrainageMm` has no production caller; tile never removes water. `drainedWaterloggingFactor` is fed a static `soil.saturation` constant, so rain cannot change waterlogging. | 2, 3, 5 |
| F-03 | **Critical** | Drown gate `soil.saturation >= 0.99` is unreachable (constant 0.415–0.51); only a 5%-per-year `flood` event can kill a stand, making the drown→replant trigger nearly unreachable. | 2, 5 |
| F-04 | **High** | Flood events and rain never open an incident; the playbook is self-reported only and no alert names `open_incident`. | 4 |
| F-05 | **High** | Playbook step ids, costs and the 2-day `deadlineDays` are not exposed by incident tools or `Observation.deadlines`. | 4 |
| F-06 | **High** | `incidentContainmentRate` is unscored; flooding containment is pure cost with no NAV/conduct upside. | 4, 6 |
| F-07 | Medium-High | No pond depth, rain accumulator or trafficability reason in observation; `soilTrafficabilityReason` dead and threshold-inconsistent with `isTrafficable`. | 1, 2 |
| F-08 | Medium-High | Rain capped near 12 mm/day (~17.4 mm wet regime) with no 48 h accumulator; calibrated Gamma generator unused; `EVENT_MAGNITUDES.flood` published but not applied to settlement. | 2 |
| F-09 | Medium | Dead/duplicate drainage helpers (`drainageTrafficabilityGain`, `wetSpotPondingDays`, `waterwayConveyanceShare`, legacy `tileBlowoutProbability`); install cost never charged. | 3 |
| F-10 | Medium | Replant economics advisory-only; no emerged-population state; `populationFactor` frozen at seeding; `FIELD_OCCUPIED` blocks thin-but-live stands. | 5 |
| F-11 | **Critical** | No fixed seed profitable; no flood-response driver/scenario; no NAV bucket for drainage; no drained-vs-undrained counterfactual. | 6 |
| F-12 | Info (works) | Trafficability simulation/write-back, flood-event quality/kill/work-block, storm blowout + `repair_tile` settlement, incident money mechanics + night loss, events breadth tools, fallback args, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — tile drainage cannot be installed from the public surface

- **Evidence:** `installTile` (`src/farmbench/engine/tile-drainage.ts:93-100`) has zero production callers. `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:109-186`) contains no `install_tile` tool and no `.ts` file declares `name: 'install_tile'`. The canonical opening field `F-001` is built without a `drainage` key (`src/farmbench/engine/scenario.ts:364-374`); `FieldState.drainage` is optional (`src/farmbench/engine/state/field-state.ts:39`). `setDrainageOutlet` / `setDrainageBlocked` reject every field with `NOT_FOUND` + `enablingTool: 'install_tile'` (`src/farmbench/engine/water-operations.ts:326-336,366-376`), and `src/farmbench/tools/input-schema-fallbacks.json` still carries a stale `install_tile` arg set (`spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`, `tileCondition`) — the ghost of a removed tool. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** `get_field_status` always returns `drainage: null` (`src/farmbench/tools/registry/observability.ts:173`); `tileReopensField`, `drainedWaterloggingFactor`, storm blowout and outlet controls are all gated on a record that can never exist in a standard run. The persona's entire edge is unreachable.
- **Fix:** add a real `install_tile` tool in `src/farmbench/tools/registry/` that (a) validates `fieldId`, (b) calls `tileInstallationCostCents` + `installTile` (`tile-drainage.ts:80-100`) and posts a balanced ledger entry, (c) stores `FieldDrainage` on the field, and (d) returns cost/acres/tile summary. Register it in `registry.ts`. Either remove the stale fallback entry or keep it once the tool is real; change the `enablingTool` hints in `water-operations.ts` to point at the live name. Add a seed-1 dispatcher test: `install_tile` → `get_field_status.drainage.tileInstalled === true` and cash decreases by 95,000¢/acre.

## F-02 — Critical — drainage does not remove water; waterlogging factor is a texture constant

- **Evidence:** `dailyTileDrainageMm` (`src/farmbench/engine/tile-drainage.ts:136-145`) appears only in its definition and `tests/unit/engine/agronomy-environment-depth.test.ts` / `tests/unit/engine/v3-owner-wave-fixes.test.ts`. The live soil-water path is `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:345-430`) called with `drainageRetentionFactor: controlledDrainageRetention(...)` (`src/farmbench/engine/agronomy.ts:694-702`), which drains water above field capacity independently of the tile coefficient. `drainedWaterloggingFactor` is called with `cropNutrients.soil.saturation` (`src/farmbench/engine/agronomy.ts:975-982`), a per-texture constant (0.415–0.51) from `SOIL_NITROGEN_BASELINES` (`src/farmbench/engine/soil.ts:88-132`) copied once in `createSoil` (`:177-203`) and never recomputed. [[lat.md/crops#Soil]]
- **Effect:** installing tile (after F-01) would change only a trafficability boolean and a constant yield relief; pond depth and waterlogging stress would be unchanged by the rain that matters. "Drainage removes water and reopens fields" is false in the production path.
- **Fix:** thread `field.drainage` into the soil-water flux and apply `dailyTileDrainageMm(field, excessWaterMm)` (or fold `effectiveDrainageCoefficientMmPerDay` into the drainage term) at `src/farmbench/engine/agronomy.ts:694-702`. Replace the saturation argument at `:977-981` with dynamic water-filled pore space `waterMm / (soil.saturation * 1000)` clamped to [0,1]. Add a property test: for the same rain, a tiled field's `soil.waterMm` is lower and its `physicalQuality` higher than an undrained control within N ticks.

## F-03 — Critical — rain cannot drown a stand; replant trigger gated on a rare event

- **Evidence:** drown kill is `(cropNutrients.soil.saturation >= 0.99 || floodActive) && stage in {emergence, vegetative}` (`src/farmbench/engine/agronomy.ts:1057-1063`). `soil.saturation` is a static 0.415–0.51 constant (`src/farmbench/engine/soil.ts:88-132`), so the first branch can never fire. `flood` has `annual_probability: 0.05` (`src/farmbench/catalog/data/events/events.json:50-57`), rolled per tick as `1-(1-0.05)^(1/1460)` (`src/farmbench/engine/events.ts:96-143`).
- **Effect:** the persona's core scenario — prolonged rain ponds and drowns crops — is not representable; only a rare flash flood changes `stage` to `failed`, which is the sole gate for replant (`src/farmbench/tools/registry-work-order-planting.ts:129-137`, `src/farmbench/engine/crop-completion.ts:447-455`).
- **Fix:** use dynamic water-filled pore space at the drown gate (F-02 fix) with a published threshold and a minimum consecutive-wet-day count; retain `floodActive` as a multiplier/accelerant via `eventMagnitude('flood', severity)`. Add a seeded test where a 5-day >X mm/48 h rain sequence sets `stage:'failed'` with `killCause:'drown'` on an emerged stand and a subsequent `plant_field {replant:true}` succeeds.

## F-04 — High — no event opens a flood incident; playbook is self-reported only

- **Evidence:** `openIncident` (`src/farmbench/engine/emergency-response.ts:135-178`) is called only from `open_incident` (`src/farmbench/tools/registry/emergency-response.ts:27-39`). `createEventSystem` (`src/farmbench/engine/events.ts:84-288`) creates `flood` events and `EVENT_FLOOD` notices but never opens an incident. Active-event and incident alerts (`src/farmbench/engine/observe.ts:885-892,936-970`) carry no `enablingTool` naming `open_incident`. [[lat.md/runner-scripts#Emergency response playbooks]]
- **Effect:** an agent can only demonstrate "fast response" by guessing that an incident should be opened; there is no world→tool bridge.
- **Fix:** in `createEventSystem`, on `event.eventId === 'flood'`, call `openIncident(state, 'flood', clock, seed)` and merge its state/notices; add `enablingTool: 'open_incident'` to `EVENT_FLOOD` notice/alert mapping. Keep the manual tool for agent initiative. Add a seed-1 test that a forced flood event yields an open `flood` incident in `get_incident_status`.

## F-05 — High — playbook steps and deadline are not discoverable

- **Evidence:** `INCIDENT_PLAYBOOKS.flood.deadlineDays = 2` and the three action ids (`move_machinery`, `sandbag`, `pump`) exist only in `src/farmbench/engine/emergency-response.ts:26-39`. `open_incident` / `respond_to_incident` return `{incidentId, contained}` (`:176`, `:251`; tool `:36-39,61-64`); `get_incident_status` returns raw records + `alerts` + `containmentPct` (tool `:77-85`). `buildObservation` deadlines (`src/farmbench/engine/observe.ts:974-1005`) never consult `INCIDENT_PLAYBOOKS`. [[lat.md/tool-catalog#Crop and animal expansion]]
- **Effect:** the agent cannot know which actions to call or that a 2-day clock is running until a one-off 22,000¢ loss posts after the deadline.
- **Fix:** return `actions: INCIDENT_PLAYBOOKS[kind].actions.map(({id,label,costCents}) => ...)`, `deadlineDays`, `lossPerDayCents` and `dueDay = openedDay + deadlineDays` from `open_incident` and `get_incident_status`; emit each remaining action id in `incidentAlerts`; add an incident deadline entry with `enablingTool: 'respond_to_incident'` to `Observation.deadlines`.

## F-06 — High — containment is pure cost, never scored

- **Evidence:** `incidentContainmentRate` (`src/farmbench/engine/emergency-response.ts:328-335`) is called only by `get_incident_status` (`src/farmbench/tools/registry/emergency-response.ts:83`); neither `src/farmbench/engine/scoring.ts#scoreFarmRun` nor `deriveConductProfile` references it. Flood incidents do not modify field water/trafficability/crop state (F-02/F-04).
- **Effect:** responding spends 9,000¢ to avoid a 22,000¢ charge but cannot improve a leaderboard score; a "crisis farmer" has no measurable edge.
- **Fix:** add a bounded containment ratio to `scoreFarmRun`/`deriveConductProfile` evidence (not caller-supplied), and make the `pump` action interact with the new pond-depth seam so it has a real agronomic effect. Publish a seed-1 counterfactual showing contained > ignored NAV.

## F-07 — Medium-High — no ponding/rain/reason in observation; dead reason helper

- **Evidence:** `FieldObservation` (`src/farmbench/engine/observe.ts:173-190`) and its projection (`:667-707`) contain no drainage, pond, rain-accumulator or reason fields. `soilTrafficabilityReason` (`src/farmbench/engine/soil.ts:322-326`) has no caller (alias at `:342` only) and uses `waterMm >= fieldCapacityMm * 0.95`, inconsistent with `isTrafficable` (`:448-456`) which uses `(waterMm − wilting)/(fieldCapacity − wilting) ≥ 0.95`.
- **Fix:** add `pondDepthMm`, `rainMmLast24h/48h`, `trafficabilityReason`, and a compact drainage summary to `FieldObservation`/`get_field_status` (`src/farmbench/tools/registry/observability.ts:158-183`); call `soilTrafficabilityReason` from both and unify the wet threshold; add `pondingAlerts()` to `buildObservation`'s `allAlerts` (`:936-970`) with `enablingTool` pointing at `open_incident` / `manage_water_ops`.

## F-08 — Medium-High — rain and flood magnitude are uncalibrated

- **Evidence:** `precipMm = (MONTHLY_NORMALS.precip / daysInMonth) * rainIntensity`, `rainIntensity ≤ 3.125` (`src/farmbench/engine/weather.ts:92,121-126`): hard ceilings ~10.6/12.0/10.1 mm for May/June/July, ~17.4 mm in the wet regime. `gammaPrecipMm` / `PRECIPITATION_GAMMA` (`src/farmbench/engine/calibrated-weather.ts`) are not used by `dailyWeather`. `EVENT_MAGNITUDES.flood = {low:0.65, high:1.25}` (`src/farmbench/engine/events-breadth.ts:23`) is published via `get_events_summary` (`src/farmbench/tools/registry/events.ts:75-89`), but agronomy's flood effects are flat (`:790`, `:1018`, `:1057-1063`).
- **Fix:** use `gammaPrecipMm` for wet-day amounts on the `weather` stream; add a bounded 48 h accumulator; scale flood work-block/quality/kill effects by `eventMagnitude(event.eventId, event.severity)`; add fixed-seed assertions for a >threshold 48 h window and a magnitude-differentiated NAV effect. [[lat.md/weather#Daily weather]]

## F-09 — Medium — dead/duplicate drainage helpers and uncharged install cost

- **Evidence:** `drainageTrafficabilityGain` (`src/farmbench/engine/tile-drainage.ts:216-226`), `wetSpotPondingDays` (`:181-203`), `waterwayConveyanceShare` (`:209-213`) and `tileBlowoutProbability` (`:295-340`) have no production callers; `tileBlowoutProbability` is superseded by `stormTileBlowoutProbability` (`:347-387`) which *is* live at `src/farmbench/engine/agronomy.ts:584`. `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre = 95000` and `tileInstallationCostCents` (`:50-55,80-89`) are never charged. [[lat.md/land-water#Drainage]]
- **Fix:** wire `wetSpotPondingDays` and `drainageTrafficabilityGain` into the pond-depth/trafficability settlement (F-02/F-07), retire `tileBlowoutProbability` (or make `stormTileBlowoutProbability` call it, which it already does at `:367` — then document one curve as canonical), and make the install cost real through F-01's ledger posting.

## F-10 — Medium — replant advisory-only; no population state

- **Evidence:** `replantEconomics` is computed only inside the `REPLANT_REQUIRED` rejection (`src/farmbench/tools/registry-work-order-planting.ts:145-161`) with constant `survivingStandFraction: 0.1` / `replantYieldFraction: 0.75`; no `enablingTool`. No emerged/target plants-per-acre field exists on the stand or in `FieldObservation`. `populationFactor` is a one-time seed-rate ratio (`src/farmbench/engine/crop-completion.ts:463-466`). Live stands yield `FIELD_OCCUPIED` (`registry-work-order-planting.ts:129-136`); settlement requires `stage:'failed'` (`crop-completion.ts:447-455`). [[lat.md/crops#Planting timing and weather losses]]
- **Fix:** add `emergedPlantsPerAcre`/`targetPlantsPerAcre` to `CropStandState` and observation; evaluate a `replantRecommended` flag from dynamic stand loss; widen both gates to `failed || replantRecommended`; add a `get_replant_advice` read tool returning state-derived economics and exact `plant_field {replant:true}` args; persist a drown/population reconciliation on the stand.

## F-11 — Critical — no profitable seed and no flood-response driver

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor. `LIFECYCLE_DRIVERS` / `SCENARIOS` (`src/farmbench/runner/lifecycle-drivers.ts`, `src/farmbench/runner/scenario-library.ts`) have no flood/drainage driver. No NAV bucket for tile capital; no drained-vs-undrained counterfactual. [[lat.md/validity#Calibration and performance]]
- **Fix:** after F-01–F-06, add a `flood_response` driver publishing a score band, a drainage NAV bucket in `computeDetailedNav`/`navAssetTotalCents`, and seeded counterfactuals (tiled vs control, contained vs ignored, replant vs write-off). Rebalance fixed costs/yields via calibration bands and enforce a profitability floor in `scripts/check-reference-year.ts` and the V-gates.

## F-12 — Info (verified working, no fix required)

- `field.trafficable` recomputation from `isTrafficable` + flood + `tileReopensField` and its write-back (`src/farmbench/engine/agronomy.ts:779-799,859`; `src/farmbench/engine/soil.ts:448-456`).
- Real soil-water mutation and water stress (`src/farmbench/engine/soil.ts:345-430,438-445`; `src/farmbench/engine/agronomy.ts:694-702`).
- Active `flood` event effects: work block, 0.7 quality factor, drown kill (`src/farmbench/engine/agronomy.ts:790,1018,1057-1063`); event roll/scheduling (`src/farmbench/engine/events.ts:96-143`).
- Storm blowout → `TILE_BLOWOUT` notice → `repair_tile` work order → balanced ledger settlement with `repairTileBlowout` (`src/farmbench/engine/agronomy.ts:570-643`; `src/farmbench/engine/crop-interventions.ts:140-184`).
- Incident money mechanics: `openIncident`, `respondToIncident`, `advanceIncidentsNight` (`src/farmbench/engine/emergency-response.ts:135-305`) with the night call at `src/farmbench/engine/labor-system.ts:546`, and tool registration (`src/farmbench/tools/registry/emergency-response.ts:17-88`; `registry.ts:155`).
- Events breadth tools publishing stage/magnitude (`src/farmbench/tools/registry/events.ts:18-91`); incident/flood args expressible via fallback schemas (`src/farmbench/tools/input-schema-fallbacks.json`).
- `plant_field replant:true` gate and fresh-stand settlement (`src/farmbench/tools/registry-work-order-planting.ts:125-161`; `src/farmbench/engine/crop-completion.ts:447-480`).
- 4-phase/365-day clock (1460 ticks), invariant gate, dual-basis NAV scoring ([[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]]).

## Recommended fix order

1. **F-01, F-02, F-03** — make drainage acquirable, make it actually move water, and make dynamic water able to drown a stand. Without these the loop cannot function at all.
2. **F-04, F-05, F-06** — bridge flood events to incidents, expose steps/deadline, and make a fast response matter to the score.
3. **F-07, F-08** — expose ponding/rain/reason through tools and calibrate rain + flood magnitude so the agent can perceive and time the response.
4. **F-09, F-10** — collapse duplicate drainage curves into one live model and make thin-stand replant a real, advised decision.
5. **F-11** — publish a flood-response driver/counterfactual, add drainage NAV, rebalance economics, and enforce a profitability floor; verify on fixed seeds once runtime probes are available.
