# Verification — second grain truck

## Method and limits

- **Source-first.** Findings were formed from current `src/` before any prior audit folder was consulted. Prior audits were not used for status; `plans/`, `deferred/` and sibling `entity-readiness/equipment/*` folders were not read.
- **Intent map read:** all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Several paths named in the prompt (`grain-handling.md`, `elevator.md`, `equipment-acquisition.md`, `auctions.md`, `fuel.md`, `drying.md`, `observe.md`, `tick.md`) do not exist as standalone files; their topics are covered in `machinery-labor.md`, `marketing-channels.md`, `finance.md`, `tool-*.md`, `tools.md`, `simulation.md` and were read there. This is document drift, not a source finding.
- **No runtime.** No `bun test`, no check chain, no live provider, no dispatcher probe. Every material claim is **source-verified** or **committed-artifact**; nothing is labelled **runtime-probed**. A fixed seed (3), ruleset (`standard`), canonical opening and 365-day horizon were recorded in `README.md` for framing only.
- **No files modified** outside `entity-readiness/equipment/second-grain-truck/`; source, tests, catalogs, config and `lat.md/` are untouched.

## Registry-to-settlement trace coverage

| Hop | Required by prompt | Covered | Source anchor |
|---|---|---|---|
| `TOOL_REGISTRY` assembly + duplicate guard | §4 | Yes | `tools/registry.ts:380-441` |
| `providerVisibleTools` / `exportToolSchemas` | §4 | Yes | `tools/registry.ts:520-522`, `:586-614` |
| `availableToolsForState` (phase/domain/state) | §4 | Yes | `tools/registry.ts:498-517`; phase index `:452-468` |
| `validateToolArgs` / `normalizeToolArgKeys` | §4 | Yes | `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`, `TOOL_ARG_ALIASES`; dispatcher call `runner/dispatcher.ts:1169`, `:1387` |
| `invokeTool` idempotency/rollback/classification | §4 | Yes | `runner/dispatcher.ts:774-805`, `:838-867`, `:1384-1407`, `:1586-1644` |
| handler → engine mutation | §4 | Yes | stages 1-10 |
| scheduler / Night caller | §4 | Yes | `engine/scheduler/index.ts:684-738`, `:1566-1690`; `engine/machinery-system.ts:301-314`, `:990-1235` |
| observation / alert | §4 | Yes | `engine/observe.ts`, `engine/observe-alerts.ts:717-726`, `:921-949`, `:1499-1523` |
| ledger / scoring | §4 | Yes | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts:461-462`, `:658`, `:686`, `:1177` |
| invariants | §4 | Yes | `engine/state/invariants.ts:788-823`, `:842`, `:896-903` |

Named symbol checks from §4:

- `catalog/equipment.ts#parseEquipmentCatalog` (`:164`), `#EQUIPMENT_OPERATIONS` (`:8`), `#validateMachine` (`:200`), `catalog/grain-handling.ts#loadGrainHandlingCatalog` (`:85`) — verified.
- `engine/machinery.ts#applyMachineWear` (`:175`), `#weatherWearMultiplier` (`:95`), `#breakdownHazard` (`:201`), `#machineGrounded` (`:401`), `#GROUNDED_CONDITION` (`:332`), `#machineFuelBurnL` (`:971`), `#machineHoursUntilService` (`:156`), `#machineMaintenanceCostCents` (`:166`) — verified.
- `engine/equipment-acquisition.ts#buyMachine` (`:17`), `#leaseMachineCostCents` (`:71`), `#sellMachine` (`:47`) — verified.
- `engine/machinery.ts#checkMachineConfigure` (`:463`), `#repairDowntimeDays` (`:554`), `#repairQuoteCents` (`:585`), `#repairNetNavCents` (`:634`), `#resaleValueAtCondition` (`:266`), `#realisticResaleValueCents` (`:305`), `#auctionRealisedGrossCents` (`:1195`), `#auctionSettlement` (`:1300`) — verified.
- `engine/calibration.ts#CALIBRATION_KINDS` (`:35`), `#CALIBRATION_INTERVAL_DAYS` (`:56`), `engine/machinery.ts#coldStartFailureRisk` (`:998`), `#machineColdExposureLossPct` (`:1011`) — verified.
- `engine/machinery-system.ts#createMachinerySystem` (`:144`), `#applyMachineLayUp` (`:990`), `#runScheduledMaintenance` (`:1139`), `#MACHINE_LAY_UP_COST_CENTS` (`:968`) — verified.
- `engine/storage-logistics.ts#storageCapacityAvailable` (`:229`), `engine/drying.ts#safeStorageMoisture` (`:68`), `engine/fuel-pricing.ts#dieselQuoteCentsPerL` (via machinery re-export), `tools/registry/machinery-logistics.ts#refuelToolEntry` (`:182`), `tools/registry/machinery.ts#machineryToolEntries` (`:180`) — verified.
- `engine/observe.ts#buildObservation`, `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` — verified.

## Cross-cutting checks

| Check | Result |
|---|---|
| Callers of every named helper searched | Yes. Notable no-caller helpers: `axleLimitLb`, `springFrostRestrictionsActive`, `grossVehicleWeightLb` (F-SGT-04); `MACHINE_SERVICE_DISTANCE_KM`, `machineServiceOverdue`, `machineOdometerKm` (F-SGT-06); `fuel_l_per_km` has no TS consumer (F-SGT-02). `scheduleHaulBooking` **is** wired via `sell_spot` (`markets-tool-sell-spot.ts:241`), contrary to a stale `lat.md` note. |
| Success and rejection/rollback paths | Handlers return unchanged state on rejection; dispatcher wraps thrown errors (`dispatcher.ts:1390-1407`) and `invokeBatch` snapshots/restores (`:1586-1644`). Tick-time double settlement is not protected (F-SGT-01). |
| Duplicate registrations | None: one registration per named tool by `grep name:`; `TOOL_BY_NAME` throws on duplicates (`registry.ts:432-441`). |
| Schema parity | Mostly closed generated schemas; one drift: factory `options` accepted by buy/lease handlers but absent from provider schema (F-SGT-08). |
| Caller-controlled economics | Machine purchase/lease prices, sale quote, repair quote, fuel price and crop sale price are engine/catalog-derived; caller `distanceKm` still controls the CDL gate (F-SGT-05) and auction reserve is caller-supplied but only affects the agent's own sale outcome. |
| Units / integers | Ledger money integer cents; `litres` safe positive integer in `refuel`; `conditionGain` finite positive in repair; bushel quantities checked against lots; `fuel_l_per_km` declared but unused (F-SGT-02). |
| ID uniqueness | Catalog machine IDs unique (`equipment.ts:170-175`); purchased machines get `nextMachineId` and reject duplicates (`machinery.ts:82-90`, `:359-363`); invariant enforces unique machine/bound-machine/inventory-lot IDs. Double settlement threatens lot uniqueness (F-SGT-01). |
| Phase / horizon | Buy/lease/haul/repair/sell `M/A/E`; `schedule_maintenance` `E`; machinery Night pass at `clock.phase === 'night'`; 365 days / 1460 ticks. Lead time can roll arrival into the next year (`dayOrdinal`, `machinery.ts:425-429`). |
| Tick persistence | Machine state, work orders, scheduled items, ledger and auction listings persist in `FarmState`; invariants run on every tick and persisted read. |

## Gate roll-up

| Stage | Exposed | Reachable | Executed | Effective | Observable+recoverable | Settled+durable | Repeatable+economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/acquisition | Pass | Pass | Pass | Pass | Pass | Pass | Partial |
| 2 Work/compatibility | Pass | Partial | Pass | **Fail** | Partial | **Fail** | **Fail** |
| 3 Field conditions | Pass | Pass | Pass | Partial | Pass | Pass | Partial |
| 4 Settings/calibration | Partial | Pass | Pass | Partial | Pass | Pass | Partial |
| 5 Operation/refuel | Pass | Pass | Pass | Partial | Pass | Pass | Partial |
| 6 Wear/service/breakdown | Pass | Pass | Pass | Partial | Pass | Pass | Partial |
| 7 Repair/parts | Pass | Pass | Pass | Partial | Pass | Pass | Pass |
| 8 Lay-up/cold start | Pass | Pass | Pass | Pass | Pass | Pass | Partial |
| 9 Storage/handling | Pass | Pass | Pass | Partial | Pass | **Fail** | **Fail** |
| 10 Resale/auction/NAV | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| 11 Failure/recovery | Pass | Pass | Pass | Partial | Pass | Pass | Partial |
| 12 Profit/repeatability | Pass | Pass | Pass | **Fail** | Partial | Partial | **Fail / not verifiable** |

Stage 2, 9 and 12 are not "fully functional" because F-SGT-01, F-SGT-03 and F-SGT-04/05 apply. No stage is classified fully functional across all seven gates once the cross-cutting defects are counted, but the machinery asset lifecycle (stages 1, 7, 8, 10) is source-supported end to end.

## What this audit proves and what it does not

**Proves (source-verified):** the second truck is a distinct catalog ID with correct prices/capabilities; it can be acquired, tracked, worn, broken, repaired, laid up, auctioned and scored as an independent asset; two truck slots are created by two delivered trucks; several advertised mechanics (distance fuel, GVW, axle frost, 500 km service, per-machine haul capability, owner-independent CDL) are unwired, caller-controlled or mis-modeled; a completed haul order has two settlement call sites.

**Does not prove (no runtime authorized):** that any dispatcher path succeeds on seed 3, that a 365-day paired run is profitable with versus without the second truck, that the double-settlement defect actually fires in a live tick, or that the shared receiving cap is reached in a specific season. Source arithmetic can establish the impossibility of "extra bushels beyond a shared 5,000 bu/day key" but cannot establish a runtime success or a realized profit figure. The published reference baseline (`README.md:3-5`, `docs/reference/scripted-year-baseline.json`) is a committed artifact for a different (whole-farm, scripted-driver) question and is not used as entity proof.

## Verdict restatement

- **Overall: Partially functional.**
- **Technical support:** partial — asset lifecycle real, truck-specific semantics weak.
- **Economic result:** not demonstrated and structurally impaired by shared receiving capacity and mis-modeled fuel.
- **Findings:** 1 Critical, 4 High, 2 Medium, 1 Low.
