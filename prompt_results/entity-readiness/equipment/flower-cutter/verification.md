# Verification record — flower cutter audit

## Method

1. Read every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current-map files used for intent: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; domain intent from `machinery-labor.md`, `scheduler.md`, `crops.md`, `crop-operations.md`, `weather.md`, `land-water.md`, `finance.md`, `events-markets.md`, `tool-domains.md`, `state-seams.md`, `state-model.md`, `scoring.md`, `invariants.md`, `enterprise-economics.md`, `marketing-channels.md`, `compliance-trade.md`, `community-welfare.md`, `spatial-realism.md`, `precision-agronomy.md`, `spatial-internals.md`, `simulation.md`, `core-primitives.md`. `plans/` and `deferred/` were not used for status.
2. `lat search` was attempted and returned no results (no embedding key configured); `lat locate`/direct reads were used. A case-insensitive search of all `src/**/*.ts` and `catalog/data/**/*.json` for `flower_cutter`, `cut_flowers`, `sunflower_flowers`, `florist`, `stemCutRate` returned zero matches.
3. Formed findings source-first from the current tree; prior audit families were not consulted for status. Traced `TOOL_REGISTRY:578` → `providerVisibleTools:736` → `exportToolSchemas:802` → `availableToolsForState:714` → `validateToolArgs:39` → `normalizeToolArgKeys:325` → `invokeTool:832` → handler → engine → scheduler/Night → observation → ledger/scoring → `assertStateInvariants:102`.
4. Ran a caller search for every named helper (`checkMachineConfigure`, `headerCoversCrop`, `buyMachine`, `leaseMachineCostCents`, `machineWorkRateFactor`, `machineGrounded`, `machineFuelBurnL`, `applyMachineWear`, `breakdownHazard`, `weatherWearMultiplier`, `runScheduledMaintenance`, `applyCalibrationConsequences`, `repairToolEntries`, `applyMachineLayUp`, `coldStartFailureRisk`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `storageCapacityAvailable`, `dailyLaborCycle`, `workerSkillFactor`, `operatorQualifiedForOperation`, `buildObservation`). An unwired helper is reported as such, not treated as a flower loop.
5. Applied all seven gates per stage and wrote an evidence matrix with exact `file#symbol:line` and one evidence label per material claim.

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

- **source-verified** — read directly from current `src/farmbench/**` or `catalog/data/**` during this audit. All stage matrix rows that describe code are in this class.
- **committed-artifact** — dated project snapshot (`lat.md/*.md`, root `README.md`, `CHANGELOG.md`). Used for intent and baseline context only; not proof of today's runtime.
- **runtime-probed** — none. No dispatcher call, no full-season run, no live provider call.
- **historical** — prior audit families; not used to establish status.

No material claim asserts runtime success. Source evidence is used only to establish absence, unreachability and arithmetic impossibility (for example, no catalog row and no flower crop id).

## Persona / frame used for arithmetic

Seed **1**, ruleset **standard**, shipped default `createRun` opening (no flower cutter in the starting fleet; a 75 hp utility tractor is available generically), horizon 365 days / 1460 ticks. The published seed-3 reference profit is a whole-farm scripted result and is **not** evidence for this machine. No cutter-specific arithmetic is possible without a catalog row.

## Trace boundary summary

- Tool surface: `tools/registry.ts#TOOL_REGISTRY:578`, `#TOOL_BY_NAME:635`, `#availableToolsForState:714`, `#providerVisibleTools:736`, `#exportToolSchemas:802`.
- Dispatch: `runner/dispatcher.ts#invokeTool:832`; `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry-types.ts#normalizeToolArgKeys:325`.
- Catalog: `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8`, `#parseEquipmentCatalog:176`; `catalog/data/equipment.json:709-739` (forage cutter only); `catalog/schemas.ts#CROP_IDS:43`.
- Machinery: `engine/machinery.ts#weatherWearMultiplier:152`, `#machineHoursUntilService:213`, `#applyMachineWear:232`, `#breakdownHazard:266`, `#machineWorkRateFactor:286`, `#GROUNDED_CONDITION:509`, `#machineGrounded:578`, `#checkMachineConfigure:701`, `#headerCoversCrop:797`, `#resaleValueAtCondition:400`, `#machineFuelBurnL:1280`, `#coldStartFailureRisk:1307`, `#auctionRealisedGrossCents:1560`.
- Machinery systems: `engine/machinery-system.ts#applyCalibrationConsequences:931`, `#applyMachineLayUp:1541`, `#runScheduledMaintenance:1724`; `engine/calibration.ts#CALIBRATION_KINDS:45`; `tools/registry/machinery.ts#machineryToolEntries:690`; `tools/registry/machinery-repair.ts#repairToolEntries:41`.
- Scheduler/labor: `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16`; `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:234`, `#operatorQualifiedForOperation:270`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:95`; `engine/workforce.ts#WORKER_SPECIALTIES:29`, `#workerSkillFactor:1114`; `engine/labor.ts#updateWorkerDay:112`, `#fatigueGainForHours:104`, `#settleWorkerPay:169`, `#assertWithholdingReconciled:221`, `#OWNER_OPERATOR_BANDS:289`, `#ownerLaborCostCents:414`, `#HOURS_PER_ORDER_PHASE_TICK:295`; `engine/labor-system.ts#dailyLaborCycle:134`.
- Crop/storage/settlement: `engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`; `engine/crop-operations.ts#applyFieldOperationCompletion:1203`; `engine/harvest.ts#harvestToInventory:538`; `engine/storage-logistics.ts#storageCapacityAvailable:371`; `engine/drying.ts#binEntryAllowed:991`; `engine/market-sale-paths.ts#GRADE_DISCOUNTS:46`; `engine/grade-discounts.ts#GRADE_DISCOUNTS:19`.
- Observation/settlement: `engine/observe.ts#buildObservation:2280`; `engine/tick.ts#runTick:80`; `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#computeNav:757`, `#computeDetailedNav:1484`, `#scoreFarmRun:968`; `engine/state/invariants.ts#assertStateInvariants:102`.

## Verdict accounting

| Stage | Verdict |
|---|---|
| 1 Identity/catalog | Not functional |
| 2 Acquisition | Not functional |
| 3 Crop scope/no-combine fallback | Not functional |
| 4 Crew/per-cut labour | Not functional |
| 5 Field conditions | Not functional |
| 6 Settings/calibration | Not functional |
| 7 Operation/capacity/refuel | Not functional |
| 8 Wear/service/breakdown | Not functional |
| 9 Repair/parts | Not functional |
| 10 Lay-up/cold start | Not functional |
| 11 Crop/enterprise interaction | Not functional |
| 12 Resale/auction/NAV | Not functional |
| 13 Failure/recovery | Not functional |
| 14 Profit/invariants/repeatability | Not functional |

Overall: **Not functional**. Technical support: **not functional** (no entity loop at all; generic analog systems have no flower caller). Economic result: **not verifiable / not demonstrated** (no cost or revenue stack for a cutter). Findings: Critical 4, High 5, Medium 3, Low 1.
