# Verification — `corn_header_8row` audit

## Scope of this verification

This audit is **source-only**. No dispatcher probe, model provider, `bun test` or full check chain was run. Every material claim is labelled `source-verified`, `committed-artifact`, `historical` or `runtime-probed` in the stage documents; there are **no `runtime-probed` claims**. Prior audits were read only after current-source findings were formed, and only to preserve finding IDs/probe ideas.

## Design documents read (contract §1)

All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Current implementation map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. Domain grounding: `machinery-labor.md`, `catalog*.md`, `crop-operations.md`, `scheduler.md`, `weather.md`, `finance*.md`, `marketing-channels.md`, `events-markets.md`, `tool-domains.md`, `invariants.md`, `scoring.md`, `simulation.md`, `state-*.md`, `testing-readiness.md`, `validity*.md`. `plans/` and `deferred/` were **not** used for status.

## Source checks performed

| Check | Source symbols | Result | Class |
|---|---|---|---|
| TOOL_REGISTRY uniqueness / visibility / schema | `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432`, `#availableToolsForState:498`, `#providerVisibleTools:520`, `#exportToolSchemas:586` | one entry per tool name (asserted at construction); no placeholder/shadow for header tools | source-verified |
| Dispatcher plumbing | `runner/dispatcher.ts#invokeToolCore:881`, guards `:936-1180`; `tools/registry-types.ts#normalizeToolArgKeys:276`; `runner/tool-validation.ts#validateToolArgs` | validation/normalization/idempotency precede handler; aliases preserved | source-verified |
| Catalog identity | `catalog/data/equipment.json:692-716,913-916`; `catalog/equipment.ts#parseEquipmentCatalog:164`, `#validateMachine:200` | one `corn_header_8row`, 6.1 m, mount combine, scope four crops, 7-day lead, condition 60 | source-verified / committed-artifact |
| Acquisition / lead time | `tools/registry/machinery.ts:333-504`; `engine/equipment-acquisition.ts#buyMachine:17`, `#sellMachine:47`; `machinery.ts#equipmentLeadTimeDays:348`, `#machineDelivered:390`; `machinery-system.ts#applyDeliveryNotices:313` | dated queue + one cash post + unique id | source-verified |
| Configure / scope / mount | `machinery.ts#checkMachineConfigure:463`, `#headerCoversCrop:527`, `#HEADER_SWITCH_HOURS:433`; `tools/registry/machinery-configure.ts:50-160,366-421`; `tools/registry-work-order-activation.ts:760-884` | four-crop scope enforced; mount and switch-hour charges absent | source-verified |
| Header fields in capacity | `tools/registry-work-orders.ts#createOperationWorkOrder:316-326`; `engine/physics.ts#planOperation:33`; `equipment.json:699-700` | hardcoded 6 m / 6 kph; catalog width/speed unused; keys absent from provider schema inventory | source-verified |
| Settings / loss | `machinery.ts#COMBINE_SETTING_WINDOWS:1033`, `#combineRotorLossPct:1054`; `harvest.ts#combineLossFromSettings:189`, `#combineSettingsInBounds:242`; `crop-completion.ts:995-999,1162`; `machinery-system.ts#applyCombineLoss:736` | loss priced once via `combineLossApplied`; windows not persisted, `combineSettings` has no writer | source-verified |
| Header mismatch | `harvest.ts#HEADER_MISMATCH_LOSS_PCT:263`, `#headerMismatchOutcome:280`, `#harvestToInventory:430`; `crop-completion.ts:1161`; `registry-work-order-harvest.ts:123-159`; `scheduler/machine-capability.ts:169-200`; `registry-work-orders.ts:1517-1529` | 18% branch has no public writer; mismatch rejected then re-queued | source-verified |
| Wear / hazard / grounding / fuel | `machinery.ts#applyMachineWear:175`, `#breakdownHazard:201`, `#machineGrounded:401`, `#machineFuelBurnL:971`; `machinery-system.ts:159-260,301-309` | helpers live; only `order.machineId` (normally combine) receives wear; header has no fuel tank | source-verified |
| Repair | `tools/registry/machinery-repair.ts#repairToolEntries:29`, `#invoke:39-295`; `machinery.ts#repairDowntimeDays:554` | repair reachable for header machine id; no pending-repair guard; named `repairStructureToolEntries` absent | source-verified |
| Winter / storm / flood | `machinery-system.ts#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`; `infrastructure-assets.ts#applyStructureWeatherDamage:343`, `#protectAssetsFromFlood:432`, `#applyFloodAssetExposure:466`; `events.ts:608-634` | flood live; storm and cold skip headers | source-verified |
| Storage gates | `storage-logistics.ts#storageCapacityAvailable:229`, `#advanceWetHoldingClocks:263`; `drying.ts#binEntryAllowed:740`; `crop-completion.ts:1348` | gates live for explicit storage actions; harvest lot appended unconditionally | source-verified |
| Resale / auction / NAV | `machinery.ts#resaleValueAtCondition:266`, `#withRecomputedResale:286`, `#auctionRealisedGrossCents:1195`, `#auctionSettlement:1300`; `tools/registry/machinery.ts:520-630`; `machinery-auction.ts:121-249`; `scoring.ts:461-462` | state-derived prices, one posting, machine removed on sale, NAV bucket live | source-verified |
| Observation | `engine/observe.ts#buildObservation`; `observe-views.ts:846-855,1013-1044,1208-1215,2068-2099` | condition, service hours, quotes, breakdown/activation alerts present; no lodging or header condition-band alert | source-verified |
| Persistence / invariants | `engine/tick.ts#runTick:80-103`; `state/invariants.ts:452-466,795-902`; `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `engine/facade.ts#stateHash` | invariants at tick and read; unique ids, ledger/cash equality | source-verified |
| Profitability reference | `docs/reference/scripted-year-baseline.json`; `README.md`; `CHANGELOG.md` | seed 3 +431,722¢; seeds 1–2 unprofitable; profitability flags checked bidirectionally | committed-artifact |

## Explicit non-probes

- No `createRun` / `createSession` / `invokeTool` dispatcher sequence was executed.
- No fixed seed, ruleset scenario or multi-year run was executed; no header-specific NAV margin or profitability number is claimed.
- No live provider, `bun test`, `bun run check`, or `lat check`-equivalents were used as proof of runtime success.
- Committed artifacts (catalog JSON, reference baseline, prior audit folders) are dated evidence only.

## Deliverable and guardrail check

- Deliverables written only to `entity-readiness/equipment/corn-header-8row/`.
- No source, test, catalog, config or `lat.md/` file was modified; no sibling entity folder was touched.
- No `lat.md/` update was made: this task added audit documentation only, not implemented functionality or architecture, and the prompt forbids modifying `lat.md/`.
- `lat check` was invoked after the task as the read-only graph validation required by `AGENTS.md`. It returned a bare `Check failed` with no diagnostics on two attempts (the `lat` CLI is not installed in the workspace shell, so the failure could not be further localized). No `lat.md/` section, wiki link or code reference was added or changed by this audit, and none of the new deliverable files contain `[[wiki links]]`, so the failure is not attributable to these outputs.
