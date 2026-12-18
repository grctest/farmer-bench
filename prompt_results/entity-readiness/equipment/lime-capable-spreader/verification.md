# Verification — lime-capable spreader (`lime_capable_spreader`)

## Evidence classes

| Class | Used in this pack for |
|---|---|
| **source-verified** | Registry entries, handlers, engine mutation helpers, constants, gates, schemas, arithmetic, dispatcher/registry plumbing, scheduler/Night call sites |
| **committed-artifact** | `src/farmbench/catalog/data/equipment.json` lime row (and `starting_fleet`), checked-in `CHANGELOG.md` statements |
| **runtime-probed** | **Nothing** — no probe was authorized or executed |
| **historical** | Finding IDs LM-USED-NAV, LIME-01/LM-HOPPER, LIME-02/LM-STALE-GATE, COMMON-06/08, F-EQ-02, LM-COLD-CAP carried from prior packs/prompt notes |

## Persona and scope recorded

- **Seed:** 3 (fixed; used only to fix the audit lens, never as profitability proof — no seed outcome was executed).
- **Ruleset:** `standard` (the default; no opt-in realism flags assumed).
- **Opening scenario:** default 365-day crop-year farm; an acidic silt-loam field with a shipped soil test; opening fleet contains `utility_tractor_75` (75 hp) but **not** `lime_capable_spreader`; opening diesel lot is summer-grade.
- **Horizon:** 365 days × 4 phases = 1,460 ticks; end-of-year NAV settlement.
- **Agent loop examined:** read `get_observation` pH / `limeAdvice`; plan around the 7-day lead; buy or lease the 12.2 m spreader with/without `lime_spreader_kit`; check tractor and operator; respect trafficability/staleness; book tonnage; account for diesel/engine hours; service at 100 h / 500 km; repair; lay up; decide keep / relist / auction.

## What was inspected

Shared design corpus: all non-test Markdown directly under `lat.md/` (priority read of `machinery-labor`, `scheduler`, `nutrient-herd-detail`, `crops`, `crop-operations`, `land-water`, `weather`, `finance`, `events-markets`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `tools`; also `scoring`, `invariants`, `enterprise-economics`, `simulation`, `architecture`, `state-model`, `design-decisions`, `error-model`, `glossary`, `validity*`, `finance-night`, `environmental-systems`, `information-programs`, `spatial-realism`, `precision-agronomy`, `season-workflows`, `catalog*`, `providers`, `runner-internals`, `persistence*`), plus root `README.md` and `CHANGELOG.md`.

Pack-specific source inspected (all current `src/`):

- Catalog: `catalog/data/equipment.json` (lime row 636–661; `starting_fleet` 1001–1062), `catalog/equipment.ts#EQUIPMENT_OPERATIONS`/`#parseEquipmentCatalog`.
- Registry surface: `tools/registry.ts#TOOL_REGISTRY`/`#TOOL_BY_NAME`/`#providerVisibleTools`/`#availableToolsForState`/`#exportToolSchemas`, `tools/registry-types.ts#normalizeToolArgKeys`/`#TOOL_ARG_ALIASES`, `tools/tool-codes.ts`, `tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS`, `runner/dispatcher.ts#invokeToolCore`/`#validateToolArgs`/`assertStateInvariants` call.
- Acquisition: `engine/equipment-acquisition.ts#buyMachine`/`#sellMachine`/`#leaseMachineCostCents`, `tools/registry/machinery.ts#machineryToolEntries` (status 43, buy 44, cancel 44.5, sell 45, maintenance 47, lease 68).
- Configuration: `engine/machinery.ts#checkMachineConfigure`/`#MACHINE_FACTORY_OPTIONS`/`#factoryOptionCapabilityMismatch`, `tools/registry/machinery-configure.ts#configureMachineToolEntry`.
- Lime booking and execution: `tools/registry-work-order-lime.ts#createLimeWorkOrder`/`#createLimeVraWorkOrders`, `tools/registry/field-work.ts#apply_lime`, `tools/registry-work-orders.ts#createOperationWorkOrder`/`#maybeActivateCropWorkOrder`, `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, `engine/scheduler/index.ts#createSchedulerSystem`, `engine/crop-completion.ts#applyCropWorkOrderCompletion`, `engine/crop-operations.ts#applyLimeWorkOrder`/`#applyFieldOperationCompletion`, `engine/crop-zone-commit.ts`, `engine/soil.ts#applyLime`/`#phQualityFactor`/`#isTrafficable`, `engine/soil-grading.ts#limeStaleStatus`/`#soilGradingQualityFactor`, `engine/observe.ts#FieldObservation`, `engine/observe-alerts.ts#fieldDecisionProjection`.
- Machinery lifecycle: `engine/machinery.ts` wear/rate/hazard/fuel/cold/auction helpers, `engine/machinery-system.ts#createMachinerySystem`/`#applyMachineColdExposure`/`#runScheduledMaintenance`/`#applyMachineLayUp`/`#applyMachineOdometer`, `engine/calibration.ts#CALIBRATION_KINDS`/`#CALIBRATION_INTERVAL_DAYS`, `engine/fuel-pricing.ts`, `engine/transaction-friction.ts#appraisalResaleCents`, `tools/registry/machinery-logistics.ts#layUpToolEntry`/`#draw_machine_from_layup`, `tools/registry/machinery-repair.ts#repairToolEntries`, `tools/registry/machinery-auction.ts#auctionToolEntries`, `engine/scoring.ts` machinery NAV sum.

## Probes

**None.** The operator forbids tests and a fixed-seed dispatcher probe was not authorized. Every dynamic claim is therefore marked *not re-probed*; no statement in this pack asserts that a dispatcher path succeeds at runtime. Static file/symbol evidence only.

## Limits

- Source inspection proves registration, wiring, formula shape and single-writer guards; it cannot prove a seeded 365-day run reaches terminal state without harness faults.
- Numeric outcomes (used-unit NAV 522,000¢, wear/hazard multipliers, bulk fuel tiers, auction fees) are arithmetic on published constants, not simulation results.
- Economic viability of this machine is **not established**; neither the scripted reference nor seed 3 is treated as proof of profitability.
- Historical artifact dates are not proof that today's source behaves identically; all current findings were re-derived from current source.

## Verdict reconstruction

- Technical support: **partially functional** (see README stage index; 9 of 13 stages fully functional, 3 partially functional, 1 not verifiable).
- Economic viability: **not established**.

Back to the [pack index](README.md).
