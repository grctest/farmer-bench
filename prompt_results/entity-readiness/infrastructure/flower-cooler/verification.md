# Verification record — flower cooler audit

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current-map files used for intent: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; domain intent from `state-seams.md`, `state-model.md`, `crop-operations.md`, `crops.md`, `weather.md`, `scheduler.md`, `machinery-labor.md`, `finance.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `enterprise-economics.md`, `marketing-channels.md`, `land-water.md`. `plans/` and `deferred/` were not used for status.
2. `lat search` returned no results (no embedding key); direct reads were used. A case-insensitive search of `src/**/*.ts` and `catalog/data/**/*.json` for `flower_cooler`, `cut_flowers`, `sunflower_flowers`, `florist`, `capacityBunches`, `holdingTemperature` returned zero matches.
3. Formed findings source-first from the current tree; prior audits were not consulted for status. Traced `TOOL_REGISTRY:578` → `providerVisibleTools:736` → `exportToolSchemas:802` → `availableToolsForState:714` → `validateToolArgs:39` → `normalizeToolArgKeys:325` → `invokeTool:832` → handler → engine → Night → observation → ledger/scoring → `assertStateInvariants:102`.
4. Ran caller searches for every named helper (`INFRASTRUCTURE_ASSET_KINDS`, `addInfrastructureAsset`, `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `clearLinkedStorageFailure`, `infrastructureBlocksField`, `failedInfrastructureKinds`, `failedStorageSpoilageFactor`, `applyStructureWeatherDamage`, `protectAssetsFromFlood`, `infrastructureDueDay`, `storageCapacityAvailable`, `binEntryAllowed`, `advanceStoredCropQuality`, `settledLotPriceCents`, `GRADE_DISCOUNTS`, `buildSettlementTicket`, `computeNav`, `computeDetailedNav`). An unwired helper is reported as such.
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
- **committed-artifact** — dated snapshot (`lat.md/*.md`, root `README.md`, `CHANGELOG.md`) used for intent only.
- **runtime-probed** — none.
- **historical** — prior audit families, not used for status.

No material claim asserts runtime success. Source evidence is used only to establish absences, dead callers and unit mismatches (for example, `StructureState:9` has no bunch field and `failedStorageSpoilageFactor:699` names only grain bins and silos).

## Persona / frame used for arithmetic

Seed **1**, ruleset **standard**, shipped default `createRun` opening (structures: barn, machine shed, grain bin, fuel tank, water system, perimeter fence; no cooler), horizon 365 days / 1460 ticks. Seed-3 reference profitability is a whole-farm scripted result, not evidence for this asset. No cooler-specific arithmetic is possible without a structure row.

## Trace boundary summary

- Tool surface: `tools/registry.ts#TOOL_REGISTRY:578`, `#TOOL_BY_NAME:635`, `#availableToolsForState:714`, `#providerVisibleTools:736`, `#exportToolSchemas:802`.
- Dispatch: `runner/dispatcher.ts#invokeTool:832`; `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry-types.ts#normalizeToolArgKeys:325`.
- Infrastructure: `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133`, `#addInfrastructureAsset:241`, `#inspectInfrastructureAsset:409`, `#clearLinkedStorageFailure:469`, `#repairInfrastructureAsset:497`, `#structureProvidesService:683`, `#failedStorageSpoilageFactor:699`, `#failedInfrastructureKinds:721`, `#infrastructureBlocksField:734`, `#applyStructureWeatherDamage:750`, `#protectAssetsFromFlood:1069`, `#assertInfrastructureState:1292`, `#advanceInfrastructureNight:1393`; `engine/infrastructure-service.ts#infrastructureDueDay:36`; `tools/registry/infrastructure.ts#infrastructureToolEntries:100`.
- Storage: `engine/state/storage-state.ts#StructureState:9`; `engine/scenario.ts#STRUCTURES:83`; `tools/registry/storage.ts#storageToolEntries:1388`; `engine/storage-logistics.ts#storageCapacityAvailable:371`, `#storedQuantityInStructure`; `engine/drying.ts#binEntryAllowed:991`.
- Quality/price: `engine/crop-quality.ts#advanceStoredCropQuality:935`; `engine/forage.ts#FORAGE_STORAGE:101`; `engine/market-sale-paths.ts#settledLotPriceCents:123`, `#GRADE_DISCOUNTS:46`; `engine/grade-discounts.ts#GRADE_DISCOUNTS:19`; `engine/elevator.ts#buildSettlementTicket:842`.
- Observation/settlement: `engine/observe.ts#buildObservation:2280`; `engine/observe-alerts.ts#noticeEnablingTool`; `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`; `engine/tick.ts#runTick:80`; `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#computeNav:757`, `#computeDetailedNav:1484`, `#scoreFarmRun:968`; `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents:34`; `engine/machinery.ts#resaleValueAtCondition:400`; `engine/state/invariants.ts#assertStateInvariants:102`.

## Verdict accounting

| Stage | Verdict |
|---|---|
| 1 Identity/catalog/discovery | Not functional |
| 2 Construction/cash/lead/placement | Not functional |
| 3 Bunch capacity/entry gate | Not functional |
| 4 Holding temperature/RH | Not functional |
| 5 Nightly decay/grade/spoilage | Not functional |
| 6 Decay-to-price | Not functional |
| 7 Inspection/failure/repair/weather | Not functional |
| 8 Enabling tool | Not functional |
| 9 Operating cost/labour | Not functional |
| 10 Observation/recovery | Not functional |
| 11 Resale/NAV | Not functional |
| 12 Failure/recovery | Not functional |
| 13 Profit/invariants/repeatability | Not functional |

Overall: **Not functional**. Technical support: **not functional** (generic analog systems have no flower-cooler caller). Economic result: **not verifiable / not demonstrated** (no cooler cost or avoided-spoilage cash). Findings: Critical 3, High 5, Medium 3, Low 1.
