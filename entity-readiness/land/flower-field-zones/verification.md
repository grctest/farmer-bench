# Verification record — flower field zones audit

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current-map files used for intent: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; domain intent from `land-water.md`, `spatial-realism.md`, `precision-agronomy.md`, `spatial-internals.md`, `crops.md`, `crop-operations.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`, `state-model.md`, `invariants.md`, `scoring.md`, `tool-domains.md`, `tool-catalog.md`. `plans/` and `deferred/` were not used for status.
2. `lat search` returned no results (no embedding key); direct reads were used. A case-insensitive search of `src/**/*.ts` and `catalog/data/**/*.json` for `cut_flowers`, `sunflower_flowers`, `florist`, `cutCount`, `bunch` in the zone modules returned no flower-specific matches.
3. Formed findings source-first from the current tree; prior audits were not consulted for status. Traced `TOOL_REGISTRY:578` → `providerVisibleTools:736` → `exportToolSchemas:802` → `availableToolsForState:714` → `validateToolArgs:39` → `normalizeToolArgKeys:325` → `invokeTool:832` → handler → engine → Night → observation → ledger/scoring → `assertStateInvariants:102`.
4. Ran caller searches for every named helper (`CROP_IDS`, `loadCropCatalog`, `LandParcelState`, `FieldState`, `FIELD_ZONES_MIN`, `FIELD_ZONES_MAX`, `assertFieldZones`, `createFieldZones`, `buildFieldZonesFromSamples`, `buildFieldZonesFromPlan`, `fieldZonesYieldFactor`, `rollupZoneScalars`, `describeFieldZones`, `appendZonedHistory`, `buildStripField`, `plantZone`, `validateZonePlant`, `advanceZoneTick`, `advanceAllZones`, `isZoneMature`, `remainingSeasonGdd`, `ZONE_GDD_TARGETS`, `ZONE_GDD_BASE_C`, `harvestZone`, `ZoneCommodityLot`, `ZONE_CATALOG_MAX_YIELD_BU_AC`, `ZONE_SAFE_MOISTURE_PCT`, `appendZoneHistory`, `rotationPenaltyForZone`, `legumeNCreditForCrop`, `fieldRollupCropId`, `isHeterogeneousField`, `parseZoneScope`, `planPlantFanout`, `planHarvestFanout`, `applyZoneDECommit`, `isZoneDEOp`, `withStandTelemetry`, `microclimateForField`, `floweringHeatGroup`, `legacyToolGuard`). An unwired helper is reported as such.
5. Applied all seven gates per stage and wrote a per-stage evidence matrix with exact `file#symbol:line` and an evidence label per material claim.

## What was and was not done

| Item | Status |
|---|---|
| Read all non-test `lat.md/*.md`, README, CHANGELOG | Done |
| Source-first findings from current `src/` | Done |
| Exact `file#symbol:line` verification for every cited symbol | Done |
| `lat search` | Attempted; no results (no embedding key) |
| `bun test` | Not run (explicitly out of contract) |
| Full `check` chain | Not run (explicitly out of contract) |
| Live model provider | Not used |
| Public-dispatcher probe | Not authorized; runtime **not re-probed** |
| Source/test/catalog/config/`lat.md/` modification | None |
| `entity-readiness/README.md` or any other index | Untouched |
| Sibling audit folders | Untouched |

## Evidence labels

- **source-verified** — read directly from current `src/farmbench/**` or `catalog/data/**`.
- **committed-artifact** — dated snapshot (`lat.md/*.md`, root `README.md`, `CHANGELOG.md`, prompt) used for intent only.
- **runtime-probed** — none.
- **historical** — prior audit families, not used for status.

No material claim asserts runtime success. Source evidence is used only to establish absences and impossible fallbacks (for example, `harvestZone:822` applies test-weight/moisture grading and `ZoneCommodityLot:811` has no cut number).

## Persona / frame used for arithmetic

Seed **1**, ruleset **standard** default with `realism_v1` zone machinery read from source for zone stages; shipped default `createRun` opening (zones absent under `standard`), horizon 365 days / 1460 ticks. Seed-3 reference profitability is a whole-farm scripted result, not evidence for flower zones. No four-cut bunch arithmetic is possible without flower crop ids.

## Trace boundary summary

- Catalog/state: `catalog/schemas.ts#CROP_IDS:43`; `catalog/crops.ts#loadCropCatalog:11`; `engine/state/land-state.ts#LandParcelState:17`; `engine/state/field-state.ts#FieldState:31`; `engine/state/realism-contracts.ts#ZoneState:12`.
- Zones: `engine/field-zones.ts#FIELD_ZONES_MIN:27`, `#FIELD_ZONES_MAX:30`, `#assertFieldZones:68`, `#fieldZonesYieldFactor:170`, `#rollupZoneScalars:249`, `#buildFieldZonesFromSamples:310`, `#buildFieldZonesFromPlan:377`, `#appendZonedHistory:409`, `#createFieldZones:461`, `#describeFieldZones:517`.
- Crop zones: `engine/crop-zones.ts#ZONE_GDD_TARGETS:118`, `#ZONE_GDD_BASE_C:137`, `#ZONE_CATALOG_MAX_YIELD_BU_AC:164`, `#ZONE_SAFE_MOISTURE_PCT:171`, `#buildStripField:195`, `#validateZonePlant:294`, `#plantZone:427`, `#advanceZoneTick:561`, `#advanceAllZones:604`, `#isZoneMature:612`, `#remainingSeasonGdd:654`, `#ZoneCommodityLot:811`, `#harvestZone:822` (lot id at :887), `#appendZoneHistory:947`, `#rotationPenaltyForZone:967`, `#legumeNCreditForCrop:990`, `#fieldRollupCropId:998`, `#isHeterogeneousField:1014`, `#legacyToolGuard:1032`, `#microclimateForField:1189`, `#floweringHeatGroup:1201`, `#withStandTelemetry:1259`.
- Fan-out/scheduler: `engine/zone-fanout.ts#parseZoneScope:35`, `#planPlantFanout:141`, `#planHarvestFanout:190`; `engine/crop-zone-commit.ts#isZoneDEOp:51`, `#applyZoneDECommit:166`; `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16`; `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234`, `#operatorQualifiedForOperation:270`.
- Observation/settlement: `engine/observe.ts#buildObservation:2280`; `engine/tick.ts#runTick:80`; `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#computeNav:757`; `engine/state/invariants.ts#assertStateInvariants:102`.
- Tool surface: `tools/registry.ts#TOOL_REGISTRY:578`, `#availableToolsForState:714`, `#providerVisibleTools:736`, `#exportToolSchemas:802`; `runner/dispatcher.ts#invokeTool:832`; `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry-types.ts#normalizeToolArgKeys:325`.

## Verdict accounting

| Stage | Verdict |
|---|---|
| 1 Identity/zone creation | Not functional |
| 2 Per-zone planting | Not functional |
| 3 GDD/maturity/repeat-cut parity | Not functional |
| 4 Zone weather/trafficability | Not functional |
| 5 Zone cut work orders | Not functional |
| 6 Bunch units/no-bushel fallback | Not functional |
| 7 Per-zone quality/unique lot ids | Not functional |
| 8 Rollup/observation | Not functional |
| 9 Rotation memory/repeat seasons | Not functional |
| 10 Failure/recovery | Not functional |
| 11 Profit/invariants/repeatability | Not functional |

Overall: **Not functional** for flower field zones. Technical support: **not functional** (generic zone machinery has no flower caller and `harvestZone` would apply bushel logic). Economic result: **not verifiable / not demonstrated** (no bunch-based four-cut revenue). Findings: Critical 4, High 4, Medium 3, Low 1.
