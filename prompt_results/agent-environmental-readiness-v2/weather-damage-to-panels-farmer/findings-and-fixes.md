# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/43-weather-damage-to-panels-farmer.md`.
Evidence classes: `source-verified` for every code anchor and `runtime-probed`
for the fixed-seed engine/dispatcher probes listed in [verification.md](verification.md).

## High

### H1 — The hail swath is not applied to panels or structures

- Where: `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`
  (structures loop, ≈lines 1520-1558).
- Evidence: `hailSwathIntensity` returns 0 for `F-001` on seed 1 / day 220, yet
  `barn` still drops `70 → 42` (28 %) on a `hail` damage call; the
  infrastructure-asset loop does use the swath, the structure loop does not.
- Impact: the "hail swath" edge is invisible to structures; a missed swath still
  totals all buildings and panels, and the swath never actually reaches the
  energy installation.
- Fix: in the structures loop, when `input.eventId === 'hail'`, resolve the
  owning field id and multiply `damagePct` by
  `hailSwathIntensity({ seed: input.seed, day: input.clock.day, fieldId })`
  (fall back to `HAIL_BACKGROUND_INTENSITY_SHARE` for field-less yard
  structures). Reuse `hailDamageForField` for the risk multiplier.

### H2 — `fire` double-damages structures

- Where: `src/farmbench/engine/events.ts#createEventSystem` (targeted burn
  ≈lines 990-1006 and the generic damage loop ≈lines 1177-1200) +
  `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS`
  (`fire` included).
- Evidence: fire-only probe (day 100 night, severity high) takes every structure
  −40 % and `water_system` a further −25 % (`70 → 30 → 5`).
- Impact: one fire event wipes the farm's structures.
- Fix: remove `'fire'` from `STRUCTURE_DAMAGE_EVENT_IDS`, or skip
  `applyStructureWeatherDamage` for `eventId === 'fire'` in the `createEventSystem`
  loop; keep the targeted 25 % burn (and `applyFireFieldAndCrewLoss`).

### H3 — Armed/staged catalog events never apply structural damage

- Where: `src/farmbench/engine/events.ts#armCatalogEvent` (line 358) and
  `src/farmbench/engine/events.ts#createEventSystem` (damage loops over
  `triggered`, not over `state.events`).
- Evidence: `armCatalogEvent(hail, day 100)` then the events system on day 100
  night leaves structures `[70,70,70,80,70,60]`; only the event record is added.
- Impact: `arm_disaster_campaign { eventId: 'hail' }` is the reliable way to test
  this lens and it is a structural no-op.
- Fix: at the start of `createEventSystem.run`, include events in `state.events`
  whose `startTick === clock.ticks` (armed or campaign) in the damage pass, with
  a per-event guard (e.g. a `lastStormDamageEventId` on structures) so a replay
  cannot repeat it.

### H4 — `get_extreme_outlook` rejects its documented arguments and throws on catalog ids

- Where: `src/farmbench/tools/registry/events.ts#eventsToolEntries`
  (`get_extreme_outlook`, order 5.05) and the schema builder in
  `src/farmbench/tools/registry.ts#fallbackInputSchema` (read-only narrowing).
- Evidence (dispatcher, seed 1): `get_extreme_outlook { eventId: 'hail' }` and
  `{ eventId: 'severe_hail', includeDeclaredTrigger: true }` both return
  `VALIDATION_ERROR` "must NOT have additional properties". Calling the handler
  directly with `eventId: 'hail'` throws
  `RangeError: unknown calibrated extreme: hail` → `HARNESS_ERROR` (harness:true)
  via `classifyToolError`. `lat.md/weather.md` documents both arguments and the
  `includeDeclaredTrigger` response fields as reachable.
- Fix: add a hand-written `inputSchema` (or have the description name `eventId`
  and `includeDeclaredTrigger`) so the provider schema admits them; add a catalog
  → calibrated id alias map (`hail → severe_hail`, `flood → major_flood`,
  `drought → severe_drought`, `frost → late_spring_frost`) and return
  `UNKNOWN_ID` rather than throwing.

## Medium

### M1 — `enabledExtremePack` gates only the heat dome

- Where: `src/farmbench/engine/events.ts#heatDomeArmedForYear` (line 653) is the
  only reader of `extremeEnabled`; the roll at ≈line 800 ignores the pack.
- Evidence: `extremeEnabled(catalogId, pack)` is used only on the heat-dome path;
  `get_extreme_outlook` reports `enabled` from the pack while the event still
  fires from the catalog rate.
- Fix: in `createEventSystem`, skip a storm-family definition when
  `!extremeEnabled(aliasFor(definition.id), enabledExtremePack)`; otherwise remove
  the pack claims from the docs and UI.

### M2 — Calibrated hail rate disagrees with the live catalog rate

- Where: `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`
  (`severe_hail`: 3-year return → 0.333) vs
  `src/farmbench/catalog/data/events/events.json` (`hail`: 0.20).
- Evidence: `extremeAnnualProbability('severe_hail')` = 0.333333; the live roll
  for `hail` uses 0.20. Other extrema match (derecho 0.057, blizzard 0.25).
- Fix: make the catalog the probability authority for every event (have
  `extremeAnnualProbability` read the resolved catalog when available) or update
  the catalog to the calibrated return interval.

### M3 — `repair_structure` is unreachable from the starting farm

- Where: `src/farmbench/tools/registry/machinery-repair.ts` (`repair_structure`,
  order 46.5, precondition lines ≈520-560) and
  `src/farmbench/catalog/data/equipment.json#starting_fleet`.
- Evidence: `repair_structure` requires `structure.constructReady === true`,
  `structure.lastConstructWorkOrderId` and a machine with the `construct`
  capability (`machineDelivered`, not grounded/laid up). The starting fleet has
  no construct-capable machine; the cheapest is `skid_loader` at 3,000,000 cents.
  `repair_infrastructure_asset` has no such precondition.
- Fix: accept a storm-damaged structure without a construct order (charging the
  same resale-proportional cost), or seed a construct-capable loader in the
  starting fleet, or add a lighter `construct_repair` op for structures.

### M4 — Hail warnings do not point at structures

- Where: `src/farmbench/catalog/data/events/events.json` (`hail` →
  `affected_systems: ["agronomy"]`) and
  `src/farmbench/engine/events.ts#eventEnablingTool`.
- Evidence: `EVENT_WATCH`/`EVENT_WARNING` for hail resolves to `scout_field`;
  `get_structure_status` is only reachable if the agent ignores the hint.
- Fix: add `structures` to the hail (and derecho/blizzard) affected systems, or
  special-case storm-family events to suggest `get_structure_status` and
  `repair_structure`.

### M5 — No storm replay guard on structures

- Where: `applyStructureWeatherDamage` writes `lastStormDamageDay`/`cause` but
  no `lastStormDamageEventId`; compare `applyFloodAssetExposure`
  (`lastFloodDamageEventId`).
- Impact: a re-run of the same tick/event can apply the same damage twice.
- Fix: stamp `lastStormDamageEventId = input.eventId` and return the structure
  unchanged when it matches, mirroring the flood path.

### M6 — Storm damage is global and 40 % per event

- Where: `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and
  `damagePct = severity * MAX_STORM_STRUCTURE_DAMAGE_PCT` applied to every
  structure (no location or protection term).
- Evidence: seed 2 takes all six structures from 60-80 to 0 in one year.
- Fix: scale damage by remaining condition (e.g. 40 % of current condition) and
  use the swath/field location once H1 lands; allow `floodProtected` or a new
  `stormProtected` flag to halve damage.

## Low

### L1 — `get_field_status` hides the energy conversion

- Where: `src/farmbench/tools/registry/observability.ts#getFieldStatus` does not
  read `field.energyUse`.
- Evidence: after `convertFieldToEnergy`, the `get_field_status` row contains no
  energy key (`runtime-probed`).
- Fix: add `energy: { technology, siteId, condition, conditionFactor }` (or at
  least `energyUse`) with `enablingTool: get_enterprise_status`.

### L2 — Observation lacks `capacityFactor` on structures

- Where: `src/farmbench/engine/observe-views.ts` struct projection and
  `src/farmbench/engine/observe.ts#buildObservation`.
- Fix: add `capacityFactor: energyCapacityFactor(structure.condition)` beside
  `stormDamagePct`.

### L3 — `get_structure_status` ignores its declared filters

- Where: `src/farmbench/tools/registry/infrastructure.ts` (`get_structure_status`,
  order 59.95) returns all structures regardless of `structure_id`/paging args.
- Fix: filter by `structureId`/`structure_id` or remove those keys from the
  provider schema so the ignored-argument policy stays honest.

### L4 — No per-field swath readout and no hail hardening

- Where: `hailSwathIntensity` is not exposed by any observation/tool; there is
  no structure hardening beyond `floodProtected`.
- Fix: surface `hailSwathIntensity` in the field observation while a hail event
  is active, and consider a hardening/hail-protection flag with a published cost.

