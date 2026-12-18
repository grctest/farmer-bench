# Findings and fixes — weather damage to panels (re-audit)

Lens: extreme weather damaging structures; surviving hail, derecho and blizzard without
losing panel and building value.

**Verdict: READY-WITH-GAPS.** Structural weather damage is real: it lowers structure
condition and resale, therefore NAV, derates metered energy, and can be repaired. But hail
still never reaches panels by swath, fire is still charged twice (now also to every machine
and every infrastructure asset), and several observation/economy seams remain declared but
unreachable or uncalibrated.

Evidence labels: **source-verified** = read in this checkout; **committed-artifact** =
committed doc/artifact; **historical** = CHANGELOG/lat.md past change; **runtime-probed** =
executed here. **No runtime probe was run in this re-audit** (no tests, no check chain, no
365-day simulation). Every claim below is static.

## Resolved since previous audit

None of the six numbered previous findings is fully resolved, but three stage-level gaps from
the previous report are closed:

- **source-verified** Structure condition is now first-class observable: the dedicated
  `get_structure_status` tool is registered (`src/farmbench/tools/registry/infrastructure.ts:475-503`),
  `buildObservation` projects every structure with condition, resale, storm damage, cause and
  an enabling tool (`src/farmbench/engine/observe-views.ts:2822-2842`), and the asset watch
  marks structures blocked/degraded (`src/farmbench/engine/observe-views.ts:2570-2587`).
- **source-verified** Hail swath now scales field-linked infrastructure assets
  (`src/farmbench/engine/infrastructure-assets.ts:1381-1391`) and storm/flood structure writes
  and NAV write-downs remain canonical (`applyStructureConditionWrite`, `scoring.ts:426-458`).
- **source-verified** `get_nav_breakdown` now publishes both holding and forced-liquidation
  basis sections with named components (`src/farmbench/tools/registry/observability.ts:1447-1521`),
  and `CALIBRATED_EXTREMES` are default-enabled (`DEFAULT_ENABLED_EXTREME_PACK`,
  `src/farmbench/engine/calibrated-weather.ts:451-460`).

## Previous findings disposition

| # | Finding | Status | Evidence |
|---|---|---|---|
| F1 | Fire damages structures twice in one tick | **Still present** (worse: machines and all assets too) | `events.ts:991-1002,1054-1062,1180-1201`; `infrastructure-assets.ts:114-120,1329-1334` |
| F2 | Hail swath never reaches structures/panels | **Partially resolved** — assets yes, panels/structures no | `infrastructure-assets.ts:1381-1391`; `events.ts:1189-1195`; `diversified-enterprises.ts:800-810` |
| F3 | Generic structure pass ignores exposure scope | **Partially resolved** — asset ids explicit, but all of them; structures still unscoped | `events.ts:1177-1192`; `infrastructure-assets.ts:1335-1347` |
| F4 | Missing site structure falls back to full condition | **Still present** (sale of the backing structure is blocked, which mitigates) | `diversified-enterprises.ts:954-955`; `structures.ts:134-141` |
| F5 | No paired storm-vs-repair counterfactual | **Partially resolved** — a named lens exists but is a synthetic power patch | `lifecycle-drivers-environmental.ts:610-647,1014-1020`; `docs/reference/scripted-year-baseline.json:746` |
| F6 | Contracted floor pays a destroyed array | **Still present** (documented as a guarantee) | `diversified-enterprises.ts:105,969-983` |

Counts: 0 resolved, 3 partially resolved, 3 still present, plus 10 new findings.

## Open findings, severity-ranked

### High

#### F1 [High] Fire is charged twice on the same structure, and once to every machine and asset

- **Where (source-verified):**
  - `src/farmbench/engine/events.ts:991-1002` (`burnedStructures`) adds a 25-point targeted
    burn to one structure per fire event; `events.ts:1054-1062` writes it.
  - The same fire then enters the generic loop at `events.ts:1180-1195` because
    `STRUCTURE_DAMAGE_EVENT_IDS` includes `'fire'`
    (`src/farmbench/engine/infrastructure-assets.ts:114-120`). `applyStructureWeatherDamage`
    subtracts up to `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`
    (`infrastructure-assets.ts:123,1329-1334`) from **every** structure (empty targets, no
    `fieldId`).
  - In the same tick `events.ts:1196-1201` calls `applyMachineStormDamage` for the fire, on
    top of the targeted `applyMachineFireDamage` at `events.ts:1046-1051`; every unsheltered
    machine loses another 40 points.
  - `assetIds: exposedInfrastructureAssetIds` (`events.ts:1177-1192`) is every registered
    infrastructure asset, so one barn fire removes 40 points from every asset too.
- **Why it matters:** one high-severity fire can take 65 points off the burned structure
  (25 + 40), 40 off every other structure, 40+ off machines and 40 off every asset, and all
  of it prices into NAV. The targeted burn is meant to be the fire loss.
- **Fix:** remove `'fire'` from `STRUCTURE_DAMAGE_EVENT_IDS`
  (`infrastructure-assets.ts:114`), and in `events.ts` skip
  `applyStructureWeatherDamage` / `applyMachineStormDamage` for `fire` (the targeted
  `burnedStructures` and `applyMachineFireDamage` already own it). If fire must also damage
  contents, call the generic pass with `structureIds: [...burnedStructures.keys()]` and the
  assets linked to that structure instead of every asset.

#### F2 [High] Hail swath never reaches panels (energy structures) or any other structure

- **Where (source-verified):**
  - Crops: `src/farmbench/engine/agronomy.ts:1769-1804` computes
    `hailSwathIntensity({seed, day, fieldId, windDirectionDeg, locationM})` and then
    `hailDamageForField({regionalIntensity, swathIntensity, hailRiskMultiplier})`.
  - Structures: `events.ts:1189-1195` passes one global `severity: eventSeverityMagnitude(event)`;
    `infrastructure-assets.ts:1338-1365` then damages every structure. The `structureIds`
    and `fieldId` inputs exist (`infrastructure-assets.ts:1312-1315`) but have no production
    caller.
  - The energy installation is a plain structure with id `ENERGY-<year>-<n>` and name
    `<tech> energy installation` (`src/farmbench/engine/diversified-enterprises.ts:800-810`),
    so it carries no field id; even the `fieldId` matching branch
    (`infrastructure-assets.ts:1341-1346`) could never match it.
  - `hailDamageForField` has exactly one caller (`agronomy.ts:1791`).
- **Why it matters:** the persona's edge is siting and protecting panels. A hail event hits
  every panel on the farm with the same 28% (medium) loss whether it is in the swath or
  kilometres away, so siting/protection cannot matter and the crop and structure worlds
  disagree about the same storm.
- **Fix:** extend `applyStructureWeatherDamage` with
  `structureSeverities?: ReadonlyMap<string, number>` and use
  `structureSeverities.get(structure.id) ?? severity` in the map at
  `infrastructure-assets.ts:1338-1365`. In `events.ts`, for `event.eventId === 'hail'`, build
  the map from each energy site (`base.extendedSystems?.diversified?.energySites`) as
  `eventSeverityMagnitude(event) * hailSwathIntensity({seed, day: clock.day, fieldId: site.fieldId})`,
  and from any other structure's id/name-derived field id; structures with no field keep the
  background share. Also pass `windDirectionDeg` (and persisted `locationM` when available)
  to the asset call at `infrastructure-assets.ts:1386` so asset and crop swaths agree.

### Medium

#### F3 [Medium] Generic structure/asset pass still ignores exposure scope (partially resolved)

- **Where (source-verified):** `events.ts:1177-1192` now passes `assetIds` explicitly, but the
  list is every infrastructure asset, so one event damages all of them. Structures remain
  unscoped (`structureIds` never passed). Hail is catalogued with
  `affected_systems: ['agronomy']` (`src/farmbench/catalog/data/events/events.json`), yet the
  loop damages structures, machines and assets for it.
- **Fix:** scope `assetIds` per event (field-linked assets for hail/wind, all only for
  farm-wide derecho/blizzard/winter storm, burned-structure-linked assets for fire); pass
  explicit `structureIds` (F1/F2). Add `'structures'` to hail's `affected_systems` if
  uniform structural hail is intended, or stop damaging structures for hail.

#### F4 [Medium] Missing site structure falls back to full condition

- **Where (source-verified):** `src/farmbench/engine/diversified-enterprises.ts:954-955`
  (`structure?.condition ?? 100`), repeated at
  `src/farmbench/tools/registry/diversification.ts:480`.
- **Mitigation:** `sell_structure` refuses a structure that backs an energy site
  (`src/farmbench/tools/registry/structures.ts:134-141`), so normal play cannot orphan it;
  legacy/partial state or a future writer can.
- **Fix:** treat a missing structure as condition 0 (or return `PRECONDITION_FAILED` naming
  `get_structure_status`) and publish `structureMissing: true` per site.

#### F5 [Medium] Panel storm-vs-repair counterfactual is still synthetic (partially resolved)

- **Where (source-verified):** `weather-damage-to-panels-farmer` is registered at
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:1014-1020` with arms
  `['intact','damaged']`, but `powerLens` (`lifecycle-drivers-environmental.ts:610-647`) only
  patches `power.availabilityFactor` 1 vs 0.55 and a synthetic electricity lot. The committed
  artifact records it as a passing NAV delta of 1,195,000c
  (`docs/reference/scripted-year-baseline.json:746`, **committed-artifact**) — a proxy, not a
  storm-versus-repair experiment. The `structure_condition` environmental lens
  (`lifecycle-drivers-environmental.ts:22-28,44-66`) does price condition 100 vs 10 across
  structures but is not part of `COUNTERFACTUAL_SPECS` and has no artifact row.
- **Fix:** add a multi-day paired lens that arms hail/derecho on the same seed, repairs the
  energy structure in one arm before day-365 settlement and not the other, and compares NAV
  plus settled revenue; or extend `powerLens` to write real structure condition/resale and run
  `settle_energy_contracts` in both arms. Regenerate through the sanctioned script.

#### N1 [Medium] `get_extreme_outlook` cannot receive `eventId`/`includeDeclaredTrigger`; extreme ids do not match event ids

- **Where (source-verified):**
  - The handler reads both (`src/farmbench/tools/registry/events.ts:109-121,170-185`), and
    `lat.md/weather.md` promises `declaredTrigger`, `triggerBasis`, `aspirational` and
    `liveBand` when `includeDeclaredTrigger` is true.
  - The recorded fallback surface is `['action','fieldId','field_id']`
    (`src/farmbench/tools/input-schema-fallbacks.json`, `get_extreme_outlook`).
    `readToolArgKeys` (`src/farmbench/tools/registry.ts:346-389`) drops `eventId` (base word
    "event" is not in the description) and `includeDeclaredTrigger` (not allowlisted, no Id
    suffix). Dispatch validates the same alias-expanded closed schema
    (`registry.ts:876-884`; `additionalProperties: false` at `registry.ts:455-465`), so Ajv
    rejects both.
  - `triggered`/`matchingEvent` compare the id with `state.events`
    (`registry/events.ts:123-130`), but `CALIBRATED_EXTREMES` ids are `severe_hail`,
    `major_flood`, `late_spring_frost`, `early_autumn_freeze` while the catalog uses `hail`,
    `flood`, `frost`, `cold_snap` (`src/farmbench/catalog/data/events/events.json`).
    `annualProbability` for `severe_hail` is 1/3, while the catalog hail rate is 0.2.
- **Fix:** give `get_extreme_outlook` a hand-written `inputSchema` (as
  `convert_field_to_energy` does, `diversification.ts:199-227`) declaring `eventId` (enum of
  `CALIBRATED_EXTREMES` ids) and `includeDeclaredTrigger: boolean`; map each extreme id to its
  catalog event id(s) for `triggered`, or return `triggered: null` with
  `basis: 'unmodelled'` when no mapping exists, and report the catalog probability when
  mapped.

#### N2 [Medium] `enabledExtremePack` gates only the heat dome

- **Where (source-verified):** the only engine consumer of `extremeEnabled` is
  `heatDomeArmedForYear` (`events.ts:648-658`, called at `791-796`). Every other catalog event
  rolls from `definition.annual_probability` (`events.ts:774-814`), and `armCatalogEvent`
  ignores the pack (`events.ts:357-394`). `get_extreme_outlook` nevertheless reports
  `enabled: extremeEnabled(eventId, enabledPack)` (`registry/events.ts:136`). `lat.md` says
  "opt-in extreme packs ... with `extremeEnabled` gating heavier scenarios"
  (`lat.md/events-markets.md`, `lat.md/weather.md`).
- **Fix:** map catalog ids to extreme ids (`hail`→`severe_hail`, `flood`→`major_flood`,
  `frost`→frost ids, `derecho`, `blizzard`, `heat_dome`) and skip a catalog event when its
  extreme id is disabled, including in `armCatalogEvent`; otherwise rename/redocument the
  pack as heat-dome-only and stop reporting `enabled` for the others.

#### N3 [Medium] Asset hail swath uses different geometry than the crop swath

- **Where (source-verified):** `infrastructure-assets.ts:1386-1390` calls
  `hailSwathIntensity({seed, day, fieldId})` with no `windDirectionDeg` and no `locationM`.
  The function defaults the wind direction from the seed/day (`weather.ts:1599-1601`) and the
  location from `fieldLocationFromId` (`weather.ts:1595`). `agronomy.ts:1774-1783` passes the
  day's `localWeather.windDirectionDeg` and the persisted `microclimate.locationM`. The asset
  path also omits `hailRiskMultiplier`.
- **Why it matters:** the same field on the same day can be in the swath for its crop and out
  for its pump/barn (or vice versa), so the two hail authorities disagree.
- **Fix:** resolve field weather once in the event loop and pass `windDirectionDeg` plus the
  microclimate `locationM`/`hailRiskMultiplier` into the asset swath call; ideally one shared
  `hailSeverityForField({seed, day, fieldId, weather, microclimate})` used by both paths.

#### N4 [Medium] Structure and machine storm damage is not idempotent per event

- **Where (source-verified):** `applyStructureWeatherDamage`
  (`infrastructure-assets.ts:1338-1365`) always subtracts `damagePct`; `StructureState` has
  `stormDamagePct`, `lastStormDamageDay` and `cause` but no `lastStormDamageEventId`
  (`src/farmbench/engine/storage-logistics.ts:53-67`). `applyMachineStormDamage`
  (`infrastructure-assets.ts:1477-1534`) has no event stamp either. Sibling paths do guard:
  infrastructure assets check `asset.lastStormDamageEventId` (`infrastructure-assets.ts:1380`),
  flood stamps `lastFloodDamageEventId`, machine fire stamps `lastFireEventId`
  (`machinery.ts:2507-2526`), and `events.ts:928-929` states "replay and reflection re-runs must
  not re-post".
- **Fix:** add optional `lastStormDamageEventId` to `StructureState` and `MachineState`, return
  unchanged when it equals `input.eventId`, and stamp it on write (one shared
  `eventDamageOnceKey` helper).

#### N5 [Medium] Annual energy settlement is a single day-365 snapshot

- **Where (source-verified):**
  - `ENERGY_SETTLEMENT_DAYS = 365` (`diversified-enterprises.ts:280`);
    `settleEnergyContracts` refuses `clock.day < 365` (`diversified-enterprises.ts:920-932`)
    and sums the full 365-day solar total (`energySeasonSolarMjTotal(365)`, `937-939`).
  - The due filter only checks `lastSettledYearIndex`/the once key (`902-910`);
    `site.installedDay` is never consulted, so a site converted on day 364 collects a full
    year at day 365.
  - No alert names the settlement: `observe-alerts.ts` contains no
    `settle_energy_contracts`/energy-settlement reference. A missed day-365 call in a
    one-year run loses the whole year because `energySettlementOnceKey` is year-scoped
    (`508-513`).
  - `lastSettledConditionFactor` uses only the day-365 condition for the whole year (`955`).
- **Fix:** prorate by install day (`daysOnline = max(0, 365 - installedDay + 1)` scaling the
  solar/wind totals, or refuse first-year settlement for sites installed that year and settle
  them next year); add a settlement-due notice with
  `enablingTool: 'settle_energy_contracts'` and allow an un-settled prior year to be settled
  (key by the year being settled); optionally integrate condition across the year instead of
  the terminal snapshot.

#### N6 [Medium] Flood protection is consumed by one night and its horizon is never enforced

- **Where (source-verified):** `protectAssetsFromFlood` stores `floodProtectedThroughDay`
  (`infrastructure-assets.ts:1670-1716`) and the tool is sold as protecting a flood window
  (`src/farmbench/tools/registry/infrastructure.ts:845-950`). But
  `applyFloodAssetExposure` strips `floodProtected` and returns without stamping
  `lastFloodDamageEventId` for non-cold assets on the first exposure night
  (`infrastructure-assets.ts:1767-1783` machines, `1799-1830` structures, `1867-1883`
  assets), so the next night of the same flood applies full damage. A repo search shows
  `floodProtectedThroughDay` is only written and displayed
  (`observe-views.ts:2832-2852`; web UI) and never read by damage logic.
- **Fix:** keep `floodProtected` while `clock.day <= floodProtectedThroughDay` (same year) and
  stamp `lastFloodDamageEventId` even when protected so one event is idempotent; clear only
  at the horizon.

### Low

#### F6 [Low] Contracted floor pays a destroyed array

- **Where (source-verified):** `diversified-enterprises.ts:105`
  (`ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`) and `969-983`: at condition 0,
  `kwhGenerated = 0` but `revenueCents = max(floorCents, 0) = annualRevenue × 0.4 × 0.5`.
- **Fix:** scale the floor by `conditionFactor` (or withhold below a service threshold such
  as `STRUCTURE_FAILED_CONDITION_PCT`) and publish the floor basis in result data.

#### N7 [Low] `get_structure_status` declares `structureId` but ignores it

- **Where (source-verified):** the fallback surface records `structureId`
  (`input-schema-fallbacks.json`), and `readToolArgKeys` keeps it because "structure" is in
  the description, but the handler is `invoke: (state) => ...` and reads no args
  (`src/farmbench/tools/registry/infrastructure.ts:481-502`).
- **Fix:** filter by `structureId` (and expose `fieldId` if useful) or drop the key from the
  recorded surface.

#### N8 [Low] `get_nav_breakdown`'s `section` argument is unreachable

- **Where (source-verified):** the handler reads `section` and pages zones/lots/heads with one
  shared cursor (`src/farmbench/tools/registry/observability.ts:1470-1481`), but `section` is
  not in `READ_ARG_ALLOWLIST` and has no Id suffix, so `readToolArgKeys` drops it
  (`src/farmbench/tools/registry.ts:346-389`).
- **Fix:** add `section` to the allowlist or give the tool a hand-written schema; ideally give
  each list its own cursor.

#### N9 [Low] Energy readouts lose condition detail

- **Where (source-verified):** `energyPaybackYears` has a condition-aware branch
  (`diversified-enterprises.ts:384-425`) but both callers pass only `technology`
  (`diversified-enterprises.ts:834`, `src/farmbench/tools/registry/diversification.ts:458`),
  so it always returns the advisory and reports a finite payback even at condition 0.
  `settleEnergyContracts` publishes `conditionFactor: settlements[0]?.conditionFactor ?? 1`
  (`diversified-enterprises.ts:1076`) for only the first site.
- **Fix:** publish per-site `conditionFactor`, `kwhGenerated` and `revenueCents` in settlement
  data; call `energyPaybackYears(technology, site, condition)` per site and return
  `null`/`Infinity` for zero output.

#### N10 [Low] Calibration seams declared but unconsumed

- **Where (source-verified):** `CALIBRATED_EXTREMES.severityBands` for `severe_hail`,
  `derecho` and `blizzard` are never consumed (only heat dome and major flood go through
  `extremeSeverityMidpoint`, `events.ts:384,853,907`; `calibrated-weather.ts:463-486`);
  `aspirationalExtremeIds` has no caller (`calibrated-weather.ts:433-437`);
  `applyStructureWeatherDamage`'s `structureIds`/`fieldId` inputs have no production caller;
  `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and the 25-point targeted fire burn are round
  constants with no calibration source (`infrastructure-assets.ts:123`, `events.ts:1000`).
- **Fix:** consume the bands in the hazard severity path or mark them `metadataOnly: true`;
  wire or remove the dead parameters; cite a calibration source for the damage caps.
