# Findings and fixes - weather damage to panels farmer

Severity is judged for an AI agent playing a 365-day season through the public tools: can it perceive exposure, protect or repair structures, and be rewarded for resilience?

Counts: Critical 0, High 1, Medium 4, Low 4.

| Id | Severity | Summary |
|---|---|---|
| WD-01 | High | Hail swath and per-structure exposure never reach structures or energy installations; every structure is hit by every storm event |
| WD-02 | Medium | Fire applies generic storm damage to all structures plus a second 25-point burn on an unrelated structure |
| WD-03 | Medium | Calibrated extreme severity bands do not feed event or structure damage |
| WD-04 | Medium | Repair needs a completed loader construct order; structures have no insurance path |
| WD-05 | Low | The extreme pack only gates the heat dome |
| WD-06 | Low | Declared extreme triggers are aspirational; live bands are provisional |
| WD-07 | Low | Structure status has no field/technology/site mapping and undersells the repair preconditions |
| WD-08 | Medium | Settlement fails open to full capacity when the structure is missing; structures lack per-event idempotency and an aggregate cap |
| WD-09 | Low | The persona profit lens is a power-availability proxy plus a static electricity lot |

## WD-01 - Hail swath and exposure never reach structures

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/events.ts:1183-1204` (call with no `structureIds`, no `fieldId`); `src/farmbench/engine/infrastructure-assets.ts:1308-1396` (structures ignore swath; assets use it only with `fieldId`); `src/farmbench/engine/weather.ts:1532-1606` (`hailSwathIntensity`, `hailDamageForField`); `src/farmbench/engine/diversified-enterprises.ts:752-765` (energy structure has no field id in id or name).
- **Why it matters:** a hail swath that misses a farm still damages its panels, and two fields cannot receive different hail damage. The agent's siting/protection decision has no effect, and machines have exposure logic the panels lack.
- **Exact fix:** persist `fieldId` on the energy structure (resolve from the `EnergySite`), register per-event exposed structure ids in `createEventSystem`, and in `applyStructureWeatherDamage` scale hail severity for structures by `hailSwathIntensity({ seed, day, fieldId })`, mirroring `infrastructure-assets.ts:1379-1396`.
- **Positive regression:** a hail event whose swath misses field A leaves A's solar structure at full condition while field B's in-swath structure is damaged. **Negative regression:** a derecho damages all structures as today and the hash is unchanged when no hail is active.

## WD-02 - Fire double-damages structures

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/infrastructure-assets.ts:112-119` (`fire` in `STRUCTURE_DAMAGE_EVENT_IDS`); `src/farmbench/engine/events.ts:991-1003` (target `structures[clock.day % length]`, +25), `:1181-1204` (generic call), `:1055-1063` (targeted write).
- **Why it matters:** one high-severity fire can cost every structure 40 points and one structure 65, and the burned building is unrelated to the ignition target.
- **Exact fix:** exclude `fire` from the generic structure-damage loop (or from `STRUCTURE_DAMAGE_EVENT_IDS` at the call site) and bind the burned structure to the persisted fire incident or the target machine's housing.
- **Positive regression:** one fire damages exactly the target structure by 25 and leaves others untouched. **Negative regression:** hail/derecho/blizzard damage and machine fire are unchanged.

## WD-03 - Calibrated extreme bands do not drive damage

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/calibrated-weather.ts:315-399` (`severityBands`); `src/farmbench/engine/events.ts:436-456` (catalog severity 0.4/0.7/1 drives damage), `:387-389,854-857,908-911` (only the heat-dome midpoint is published).
- **Why it matters:** the severe-hail band [0.4, 1] and the blizzard/derecho bands are decorative; panel damage is set by a generic event severity label.
- **Exact fix:** when the matching event triggers, pass `extremeSeverityMidpoint(extremeId, band)` into `applyStructureWeatherDamage` (or record it on the event), and add a test that the calibrated band bounds realized damage.
- **Positive regression:** a `severe_hail` event's structure damage lies within the calibrated band. **Negative regression:** non-calibrated events keep the catalog severity path.

## WD-04 - Repair chain and no structure insurance

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/machinery-repair.ts:500-560` (construct order + loader preconditions); `src/farmbench/engine/insurance.ts` (no structure cover); `src/farmbench/tools/registry/infrastructure.ts:448-478` (status does not disclose the chain).
- **Why it matters:** a loader-less agent cannot repair panels; the only advertised path is a long machinery chain, and there is no insurance alternative for a weather loss.
- **Exact fix:** surface a repair quote with blockers in `get_structure_status`, allow a contractor construct order for the repair, and either add structure damage cover to the insurance seam or document that structures are self-insured.

## WD-05 - The extreme pack only gates the heat dome

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/calibrated-weather.ts:451-456`; sole call site `src/farmbench/engine/events.ts:653-655,778`.
- **Why it matters:** the documented "only listed ids are enabled" contract holds for one of eight extremes; hail/derecho/blizzard cannot be toggled.
- **Exact fix:** map each extreme id to its catalog event(s) and zero the annual probability when disabled, or rename the pack to `heatDomePack` and document it.

## WD-06 - Declared triggers are aspirational

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/calibrated-weather.ts:315-399` (`aspirational: true` for derecho and heat_dome, liveTrigger notes); `src/farmbench/engine/events.ts:647-660,806-820`; published at `src/farmbench/tools/registry/events.ts:102-176`.
- **Why it matters:** the published 75 mph and 35 C x 5-day triggers are unreachable; agents reading the outlook may overestimate the hazard while damage uses the catalog label.
- **Exact fix:** calibrate the live generator to the declared bands or publish the provisional live band as the authority (and stop marking it aspirational), consistently in the outlook and in damage.

## WD-07 - Structure status mapping

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/infrastructure.ts:448-478` (`enablingTool: 'repair_structure'` always; no field/technology/linked site).
- **Why it matters:** the agent cannot tell from the structure row that `ENERGY-...` is a solar site on field F, nor that repair needs a construct order and a loader.
- **Exact fix:** add `fieldId`, `linkedSiteId`, `technology` and `repairBlockers` to the row; set `enablingTool` only when repair is actionable.

## WD-08 - Settlement fails open and structures lack idempotency

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/diversified-enterprises.ts:899-906` (`structure?.condition ?? 100`); `src/farmbench/engine/infrastructure-assets.ts:1350-1366` (structures have no `lastStormDamageEventId` guard, unlike assets at `:1383`).
- **Why it matters:** a missing structure pays full energy capacity; and repeated calls/events have no structure-level idempotency or annual aggregate cap.
- **Exact fix:** refuse settlement (`STRUCTURE_MISSING`) or use a zero factor when the site exists without its structure; add a per-event idempotency stamp and an annual aggregate damage cap for structures.

## WD-09 - Persona profit lens is a power proxy

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1013-1019` (`powerLens(... 1, 0.55, ['intact','damaged'])`), `:609-646` (`powerLens` sets `power.availabilityFactor`, adds an automation asset, rewrites an electricity lot).
- **Why it matters:** the arm labels say intact/damaged, but no structure condition or energy site changes; the counterfactual measures power availability, not weather damage.
- **Exact fix:** transform the energy structure's condition (100 -> 40) on a converted-field state and recompute NAV, or add a paired hail-exposed vs sheltered driver arm and publish the artifact.
