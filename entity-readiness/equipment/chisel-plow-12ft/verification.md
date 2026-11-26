# Verification — chisel plow (12 ft)

## Method

1. Read all non-test `lat.md/*.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. Treated `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the current map. Did **not** consult `plans/` or `deferred/` for status.
2. Adopted a fixed-seed persona on paper: seed **3**, ruleset `standard`, `CANONICAL_OPENING_ID`, horizon 365 days / 1460 ticks. Seed 1 used only for guard-path reasoning.
3. Formed findings from current `src/` first (catalog → registry/dispatcher → handlers → engine → scheduler/Night → observation → ledger/NAV → invariants), then checked sibling audit folders for ID/probe conventions only.
4. Ran no dispatcher probe, no `bun test`, no check chain, no live provider. All functional claims are source-derived.

## Evidence labels

| Label | Meaning | Used here for |
|---|---|---|
| `source-verified` | Read directly from current `src/` file and symbol with line number | Every stage claim and every finding |
| `committed-artifact` | Dated published evidence; not proof of current source behavior | Reference-year profit figures in `README.md`/`CHANGELOG.md`, explicitly not used as entity proof |
| `runtime-probed` | Fixed-seed dispatcher run executed this session | **None** |
| `historical` | Prior audit folder, IDs/probes only | `agent-readiness*/`, `entity-readiness/equipment/*` ID conventions; not used for status |

## Claims deliberately not made

- No claim that any tool call "succeeded" at runtime. Source-only audits can prove a defect or impossibility, not dispatcher success.
- No claim that seed 3 (or seed 1) profitability establishes this plow's economics. The published reference is a scripted-driver reproducibility artifact, not a plow-only lifecycle.
- No claim that a helper is wired merely because it is exported: callers were checked (e.g. `applyCalibrationConsequences` has a live caller at `machinery-system.ts:297`; `refugePlantedAcresCheck`-style advisory seams were not assumed live).
- No claim of a double registration: `TOOL_BY_NAME` throws on duplicates (`registry.ts:431-441`), and `machineryToolEntries`, `repairToolEntries`, `auctionToolEntries`, `configureMachineToolEntry`, `calibrateToolEntry`, `refuelToolEntry`, `layUpToolEntry` spread into one ordered array (`:169`, `machinery.ts:634-635,679,841`).

## Checks executed

| Check | Command / method | Result |
|---|---|---|
| Catalog identity | Read `catalog/equipment.ts:8-29,87-197` and `catalog/data/equipment.json:302-327,931-935` | One `chisel_plow_12ft` machine, one starting-fleet row; 1,400,000 / 735,000 / 31,500¢; 0-day lead; 150 hp; 3.7 m; `till`; fleet condition 60 / 600,000¢ resale anchor, `engine_hours: null` |
| Duplicate registrations | Grep tool names across `tools/registry/**` and `registry.ts` assembly | No duplicate `till` or machinery tool name; uniqueness asserted at load |
| Schema parity | `input-schema-fallbacks.json` key inventory vs handler `asRecord`/`stringArg` reads | Handler args admitted for the machinery set; `lease_machine` option keys missing (CP12-015) |
| Caller search | `grep -rn` for every named helper in §4 | All listed helpers exist; see stage docs for call sites; `applyFieldOperationCompletion` has no depth/pass consumer (CP12-004) |
| Trust-boundary economics | Read buy/lease/sell/repair/auction/refuel/calibrate handlers | One cash post per sale/purchase; `calibrate_equipment` no-kind path posts nothing (CP12-001) |
| ID uniqueness / tick persistence | Read `core/ids.ts` usage, `state/invariants.ts:89`, `tick.ts:80`, `ledger.ts:132`, `scoring.ts:813` | Hub and settlement paths present; no runtime execution |
| Units / integers | Read `fuel-pricing.ts`, `machinery.ts` money helpers, `core/money.ts` contracts | Litres and cents integer-safe at the traced posts; no fractional-quantity finding |

## Checks not executed (explicit)

- `bun test`, `bun run check`, `scripts/check-reference-year.ts`, catalog CLI check, any `farmbench run` driver, any `--driver ai`/provider call, any fixed-seed dispatcher probe. No files in `src/`, `tests/`, catalogs, config or `lat.md/` were modified; no sibling folder was touched. `lat check` was attempted via the validation tool and returned a generic `Check failed` with no diagnostics; the `lat` CLI is not on `PATH` in this environment. Since this audit changed no `lat.md/` file, that failure is not attributable to its deliverables.

## Gate roll-up

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/acquisition | Pass | Pass | Pass | Pass | Pass | Pass | Partial (lease: CP12-006) |
| 2 Work/compatibility | Pass | **Fail** (CP12-002) | **Fail** | **Fail** | Partial | Pass | **Fail** |
| 3 Field conditions | Pass | Pass | Partial | Partial | Pass | Pass | Partial |
| 4 Settings/depth | Pass | **Fail** (CP12-004) | **Fail** | **Fail** | Partial | Partial | **Fail** |
| 5 Capacity/fuel | Pass | Pass | Partial | Partial | Pass | Pass | Partial |
| 6 Wear/service | Pass | Pass | Partial | **Fail** (CP12-003/005/008/011) | Pass | Pass | Partial |
| 7 Repair/parts | Pass | Pass | Pass | Partial (CP12-007) | Pass | Pass | Partial |
| 8 Lay-up/cold | Pass | Pass | Pass | Partial (CP12-013/014) | Pass | Partial | Partial |
| 9 Crop interaction | Pass | Pass | Pass | Partial (CP12-003/004) | Pass | Pass | Partial |
| 10 Resale/NAV | Pass | Partial (CP12-006) | Pass | Partial (CP12-001) | Pass | Pass | Partial |
| 11 Failure/recovery | Pass | Pass | Partial | Partial | Pass | Pass | Partial |
| 12 Profit/repeat | n/a | n/a | Not re-probed | Not re-probed | n/a | Pass (source) | Not verifiable |

## Source inventory (exact symbols referenced across stage docs)

- Catalog: `catalog/equipment.ts#EQUIPMENT_OPERATIONS:8`, `#MachineSchema:87`, `#parseEquipmentCatalog:164`, `#assertNoOrphanImplements:224`; `catalog/data/equipment.json:302-327,931-935`.
- Registry/dispatch: `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:431`, `#availableToolsForState:498`, `#providerVisibleTools:520`, `#exportToolSchemas:586`; `runner/dispatcher.ts#invokeTool:798`, `#idempotencyKey:775`; `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry-types.ts#normalizeToolArgKeys:276`; `tools/input-schema-fallbacks.json` keys.
- Handlers: `tools/registry/machinery.ts#buyMachine tool:309`, `#sell_machine:511`, `#schedule_maintenance:639`, `#lease_machine:683`; `tools/registry/machinery-repair.ts#repair_machine:33`; `tools/registry/machinery-configure.ts#configureMachineToolEntry:19`; `tools/registry/machinery-auction.ts#auctionToolEntries:25`; `tools/registry/machinery-logistics.ts#calibrateToolEntry:41`, `#refuelToolEntry:182`, `#layUpToolEntry:705`; `tools/registry/scheduler.ts#start_work_order:272`, `#activate_work_order:291`.
- Work orders: `tools/registry-work-orders.ts#createOperationWorkOrder:184`; `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269`; `tools/registry-work-order-activation.ts#resolveMachineBinding:753`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68`; `engine/scheduler/index.ts#postWorkOrderCosts:1212`.
- Engine: `engine/equipment-acquisition.ts#buyMachine:17`, `#leaseMachineCostCents:71`; `engine/machinery.ts#weatherWearMultiplier:95`, `#machineHoursUntilService:156`, `#applyMachineWear:175`, `#breakdownHazard:201`, `#machineWorkRateFactor:214`, `#checkMachineConfigure:463`, `#repairQuoteCents:585`, `#machineFuelBurnL:971`, `#coldStartFailureRisk:998`, `#machineColdExposureLossPct:1011`, `#auctionRealisedGrossCents:1195`, `#auctionSettlement:1300`, `#fullConditionValueCents:256`, `#resaleValueAtCondition:266`; `engine/machinery-system.ts#createMachinerySystem:144`, `#fuelCapacityFor:407`, `#regimeFuelUplift:465`, `#applyCalibrationConsequences:620`, `#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`, `#runScheduledMaintenance:1139`; `engine/crop-operations.ts#machinePhysicsForOrder:96`, `#applyFieldOperationCompletion:1000`; `engine/tillage-policy.ts#TILLAGE_POLICIES:23`, `#tillageSystemForbids:98`; `engine/calibration.ts#CALIBRATION_KINDS:35`, `#calibrationFuelUpliftPct:257`; `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS:4`; `engine/physics.ts#planOperation:33`.
- Settlement: `engine/ledger.ts#postLedgerEntry:132`; `engine/scoring.ts#scoreFarmRun:813`, machinery bucket `:461`; `engine/state/invariants.ts#assertStateInvariants:89`; `engine/tick.ts#runTick:80`; `engine/observe.ts#buildObservation:1669`; `engine/observe-views.ts:1282-1324`; `engine/observe-alerts.ts:927-946,1499`; `engine/finance/obligations-night.ts#machineryLeaseNight:335`.
