# Verification — generator (generator infrastructure asset)

## Persona, seed and horizon

| Item | Record |
|---|---|
| Persona | AI agent running a full 365-day standard season responsible for one backup generator: register, inspect on the 100-day clock, keep fuel above the two-night reserve, survive a seeded grid outage, restore with a `construct` work order, confirm powered automation resumes |
| Seed | `generator-audit-2026` (recorded only; **not re-probed**) |
| Ruleset | `standard` |
| Opening scenario | `standard` / `CANONICAL_OPENING_ID` — opening inventory contains `grain_bin` and `silo` assets at condition 70 but **no generator** and no power seam (`scenario.ts#OPENING_INFRASTRUCTURE`, 190–196), so registration is required |
| Horizon | one crop year, day 1–365, `yearIndex 0`, 4 phases/day, 1,460 ticks |

## Evidence classes used

- **source-verified** — derived from current `src/` symbols and call chains; the default for every stage claim here.
- **committed-artifact** — dated docs/release notes (`lat.md/`, `CHANGELOG.md`) used for design intent and historical remediation notes, not as proof of today's runtime.
- **historical** — prior report IDs, used as leads only and re-derived before being carried forward.
- **runtime-probed** — none in this audit. No fixed-seed dispatcher probe was authorized/executed; no `bun test`, check chain or live model provider was run.

## Sources inspected (current)

- Design docs: all non-test Markdown directly under `lat.md/` (focus: `land-water.md#Drainage/#Farm utilities/#Farm security/#Parcels and ownership`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `state-model.md`, `invariants.md`, `simulation.md`, `state-seams.md`, `engine-support.md`), plus root `README.md` and `CHANGELOG.md`. `plans/`/`deferred/` were not used to establish status.
- Engine: `infrastructure-assets.ts`, `infrastructure-service.ts`, `power-system.ts`, `automation.ts`, `automation-assets.ts`, `events.ts`, `scheduler/index.ts`, `farm-security.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `scoring-nav-helpers.ts`, `market-system.ts`, `crop-operations.ts`, `machinery-repair.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `tick.ts`.
- Tool layer: `tools/registry/infrastructure.ts`, `tools/registry/operations.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`/`.json`, `runner/tool-validation.ts`, `tools/registry/field-work-irrigation-gates.ts`, `tools/registry/housing.ts`, `tools/registry/storage.ts`.
- Prior pack: `prompt_results/entity-readiness/infrastructure/generator/` (read for historical leads only; overwritten by this audit).

## Symbol coverage (source-verified)

- `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` (162–176), `#infrastructureDueDay` (via `infrastructure-service.ts:53,58`), `#addInfrastructureAsset` (730–781), `#assertInfrastructureState` (3021–3164), `#inspectInfrastructureAsset` (909–966), `#advanceInfrastructureNight` (3167–3324), `#repairInfrastructureAsset` (1003–1060), `#clearLinkedStorageFailure` (975–1000), `#CONSTRUCT_CONDITION_GAIN_PCT` (111), `#applyInfrastructureConstruction` (1066–1152), `#applyStructureConstruction` (1540–...), `#infrastructureBlocksField` (1247–1257), `#failedInfrastructureKinds` (1234–1245), `#failedInfrastructureCount` (1156–1163), `#structureProvidesService` (1181–1185), `#failedStorageSpoilageFactor` (1203–1231), `#barnCapacityLossHead` (1172–1178), `#applyStructureWeatherDamage` (1307–1447), `#applyFloodAssetExposure` (1742–...), storm/flood caps (123,126,129).
- `power-system.ts#GENERATOR_REGISTRATION_KW` (103), `#GENERATOR_REGISTRATION_FUEL_L` (104), `#GENERATOR_BURN_L_PER_KW_NIGHT` (90), `#GENERATOR_LOW_RESERVE_NIGHTS` (100), `#generatorInfrastructureFactor` (125–136), `#generatorUsable` (137–157), `#powerAvailable` (233–242), `#derivePowerAvailabilityFactor` (193–213), `#applyPowerAvailabilityBucket` (217–230), `#reportGridOutage` (246–325), `#advancePowerNight` (361–434), `#installGenerator` (477–521), `#lowGeneratorReserveAlert` (805–827), `#POWER_LOAD_SHEDDING_MODE` (764).
- `tick.ts#runTick` (83–120), `automation.ts#runNightAutomations` (547–859), `events.ts` storm/flood calls (1177–1221), `scheduler/index.ts` infra gates (964–999) and Night caller (2307–2314), `observe.ts#buildObservation`/`observe-views.ts#projectAssetWatch`/`#projectInfrastructureView`, `scoring.ts#collectRawSums`/`#environmentalQualityBreakdown`, `state/invariants.ts#assertStateInvariants`.

## Resolved since prior audit

The prompt's "Current implementation notes (post-remediation)" were cross-checked against today's source; dated IDs are **not** re-reported as open:

- **F-G1 (resolved).** `src/farmbench/tools/registry/infrastructure.ts#register_infrastructure_asset` calls `installGenerator(registered, GENERATOR_REGISTRATION_KW, GENERATOR_REGISTRATION_FUEL_L)` for a generator at `conditionPct:100` (lines 229–236), closing the no-capacity/no-fuel and cash/NAV findings. Current source confirms it.
- **F-01/F-02/F-05 (resolved).** Construct work orders are `construct_infrastructure` bound by `assetId` (infrastructure.ts:324–329, 345–353); storm damage gets `assetIds` from `events.ts:1177–1179`; `protect_flood_assets` accepts asset ids (infrastructure.ts:845–...). Current source confirms.
- **F-03 (resolved).** Failed-asset field block discloses ids/kinds with `repair_infrastructure_asset` (`scheduler/index.ts:974–998`, `infrastructure-service.ts#infrastructureFieldGate`); repeat due/failure notices are suppressed by `lastDueNoticeYearIndex`/`lastFailureNoticeYearIndex` and cleared on repair; NAV helpers agree (`scoring.ts#collectRawSums` + `scoring-nav-helpers.ts`). Current source confirms.
- **Verified present.** `generatorInfrastructureFactor`, `generatorUsable`, `powerAvailable` and `advancePowerNight` consume the registered capacity/fuel; notice enabling tools are honoured (`observe-alerts.ts#noticeEnablingTool`).
- **Preserved caveat.** No fixed-seed generator economics evidence exists (runtime probing forbidden here), and the projection's `assets` rows carry fewer fields than `get_infrastructure_status` — re-verified as **GN-03** (Low), a historical lead now confirmed open in current source.
- **GN-STATUS-FIELD-PARITY (historical).** Prior Low finding; re-derived from current `observe-views.ts:2843–2856` and carried as GN-03, not assumed open from the dated report alone.

## New findings from this re-audit

- **GN-01 (Medium)** — `report_grid_outage` `extend`/`cause` advertised but unreachable through the public tool surface (operations.ts:937–945 vs input-schema-fallbacks.json and registry.ts#VALIDATION_ARG_KEYS). Not present in the prior pack.
- **GN-02 (Medium)** — persisted `field.infrastructureServiceFactor` (with generator derate) has no live reader; same seam rated Medium in sibling infrastructure packs, here re-verified in current source.
- **GN-03 (Low)** — observation asset-row field parity (historical, re-verified).

## Limits

- No runtime success, no profitability claim and no dispatcher-path assertion is made. All "effective" results are source-level: a live writer/caller chain was found, not executed.
- Source arithmetic (100,000c registration, 15,000c repair, 1 L/night burn, 100 L/30-night outage cover, 135c/L refuel) is a derivation from published constants, not a seeded outcome.
- Storm/flood probabilities and seeded draws were not re-rolled; reachability of weather damage is argued from `events.ts` call sites and published non-zero event probabilities, not a run.

Back to the [pack index](README.md).
