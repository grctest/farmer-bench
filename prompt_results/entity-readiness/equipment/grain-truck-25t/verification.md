# Verification record — grain truck + trailer (25 short tons) (`grain_truck_25t`)

## Verification boundary

- **No runtime probe was authorized.** No dispatcher probe, `bun test`, full `bun run check`, or live provider call was executed. Every material claim is `source-verified` from current `src/farmbench/**`, `committed-artifact` from catalog/design docs, or explicitly marked `historical`/`not verified`. No `runtime-probed` success is claimed.
- **Persona framing used for evidence only:** seed **3**, ruleset **`standard`**, canonical default opening fleet, horizon 365 days / 1460 ticks. No seed-1 or reference profitability is assumed to prove this entity.
- Source-first: findings were derived from current source before any prior audit folder was consulted; no prior grain-truck audit exists and sibling equipment audits were used only for document structure.

## Trace completion check (§3 + §4)

| Required trace element | Covered | Where |
|---|---|---|
| Public tool/action + exact schema | Yes | Every stage doc, "Public tool / action + exact schema" paragraph |
| `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` | Yes | `tools/registry.ts:380-429,520-522,586-644` |
| `availableToolsForState` / phase + state predicates | Yes | `tools/registry.ts:498-517`; stages 1–5,9 |
| `validateToolArgs` / `normalizeToolArgKeys` | Yes | `runner/tool-validation.ts:39-71`; `tools/registry-types.ts:206,276`; `runner/dispatcher.ts:1169-1179,1385-1389` |
| `invokeTool` / idempotency / rollback | Yes | `runner/dispatcher.ts:774-881,1363-1421`; stage 11 |
| Handler → engine mutation | Yes | All 12 stage docs |
| Scheduler / Night caller | Yes | `engine/tick.ts:26-43`; `engine/systems.ts:136-217`; `engine/machinery-system.ts:301-314` |
| Persisted state + invariants | Yes | `engine/state/invariants.ts:462-465,795-903`; `invariants-foundation.ts:265-363,539-571` |
| Observation / alert | Yes | `engine/observe.ts`, `engine/observe-alerts.ts`; stages 3,6,8,11 |
| Ledger / NAV settlement | Yes | `engine/ledger.ts`, `engine/scoring.ts:461-462`, `applyEffects` citations in each stage |
| Exact source symbols with `file:line` | Yes | Every stage doc "Exact source symbols" paragraph and every finding |
| Evidence class per claim | Yes | Evidence matrices + per-stage class line |
| All 7 gates applied | Yes | Gate assessment at the end of every stage doc |

## Named helper/constant caller audit

| Named symbol | Live caller? | Result |
|---|---|---|
| `parseEquipmentCatalog`, `validateMachine`, `EQUIPMENT_OPERATIONS` | Yes | `catalog/equipment.ts:160,176,258` |
| `loadGrainHandlingCatalog` | Yes via catalog bundle | `catalog/grain-handling.ts:84-91` |
| `applyMachineWear`, `weatherWearMultiplier`, `breakdownHazard`, `machineGrounded` | Yes | `engine/machinery-system.ts:218-259` |
| `GROUNDED_CONDITION` | Yes | `engine/machinery.ts:401-403` → `machine-capability.ts:81-92` |
| `machineFuelBurnL`, `defaultFuelCapacityL` | Yes (hours basis) | `machinery-system.ts:198-202,379-398`; `scenario.ts:348` |
| `machineHoursUntilService`, `machineMaintenanceCostCents` | Yes | `machinery-system.ts:1152-1164`; `observe-alerts.ts:717-721` |
| `buyMachine`, `sellMachine`, `leaseMachineCostCents` | Yes (tools) | `tools/registry/machinery.ts:481-483,608-610,823` |
| `checkMachineConfigure`, `resolveFactoryOptions` | Yes | `tools/registry/machinery-configure.ts:143-160,196-242` |
| `repairDowntimeDays`, `repairQuoteCents`, `repairNetNavCents` | Yes | `tools/registry/machinery-repair.ts:170-196,271-292` |
| `resaleValueAtCondition`, `realisticResaleValueCents`, `auctionRealisedGrossCents`, `auctionSettlement` | Yes | `machinery.ts:286-315`; `machinery-auction.ts:180-224`; `machinery.ts:551` |
| `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` | Yes | `machinery-logistics.ts:76-90,152-154`; `machinery-system.ts:465-490` |
| `coldStartFailureRisk`, `machineColdExposureLossPct` | Yes | `machinery-system.ts:181-185,1097-1103` |
| `createMachinerySystem`, `applyMachineLayUp`, `runScheduledMaintenance`, `MACHINE_LAY_UP_COST_CENTS` | Yes | `machinery-system.ts:144-376,990-1057,1139-1235,968` |
| `storageCapacityAvailable`, `safeStorageMoisture`, `dieselQuoteCentsPerL`, `refuelToolEntry`, `machineryToolEntries` | Yes | `storage.ts:711-717,945`; `machinery-logistics.ts:217-225,182-519`; `registry.ts:169` |
| `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | Yes | `observe.ts:1669`; `tick.ts:80`; `ledger.ts`; `scoring.ts:813`; `invariants.ts` hub |
| `fuel_l_per_km`, `payload_tons`, `MACHINE_SERVICE_DISTANCE_KM`, `axleLimitLb`, `grossVehicleWeightLb`, `springFrostRestrictionsActive` | **No** | GT-001, GT-002, GT-003 |
| `scheduleHaulBooking` | No registered tool | Advisory only; live capability is `haul_load`/`schedule_delivery`/`sell_spot scheduleHaul` (`lat.md/marketing-channels.md:41`) |

## Consistency and parity checks

- **Duplicate registrations:** none — `TOOL_REGISTRY` throws on duplicate names (`tools/registry.ts:431-441`); the truck-related tools appear once each in the per-domain arrays.
- **Caller-controlled economics:** direct-sale and elevator settlement ignore caller prices on live paths (`tools/registry/machinery.ts:511-632`; `logistics.ts:1033-1041`); auction reserve is a caller-supplied **floor**, not a price; refuel/freight/diesel are engine-derived. No caller price mint found.
- **Units/integers:** `refuel` requires safe-integer litres (`machinery-logistics.ts:194-197`); `reservePriceCents` must be a safe integer (`machinery-auction.ts:80-91`); freight/queue costs are safe-integer cents (`elevator.ts:79-82,93-95`); `machineFuelBurnL` rounds to 2 dp (`machinery.ts:989-994`).
- **ID uniqueness:** machine IDs from issued sequence (`tools/registry/machinery.ts:82-90`); listing IDs from tick (`machinery-auction.ts:94`); notice ids deduplicated (`core/ids.ts#uniqueNoticeId`); auction/lot IDs bounded by invariants.
- **Phase/horizon:** acquisition `M/A/E`, maintenance `E`, observations `*`; dispatcher blocks `end_phase` past the horizon (`dispatcher.ts:1195-1223`).
- **Tick persistence:** condition, hours, resale, fuel, outOfService/readyTick, calibrationDays, lay-up seams persist and are invariant-checked; **distance does not persist in `standard`** (GT-003).

## Verdict consistency

- Overall **Partially functional**: 10 of 12 stages are partially functional, 2 fully functional, 0 not functional / not verifiable as a whole.
- Technical support **Partially functional**: core acquisition/wear/repair/lay-up/settlement/auction/NAV loops are source-wired; five material mechanics are dead or inert (GT-001–004, GT-006).
- Economic result **Not verifiable from source alone**: no authorized runtime probe and no truck-specific fixed-seed 365-day NAV was measured. Source-derived cost drivers are real but the advertised fuel rate is not in the ledger.
- Finding counts: **Critical 0 · High 2 · Medium 5 · Low 4**.

## Housekeeping

- No source, test, catalog, configuration or `lat.md/` file was modified.
- Sibling `entity-readiness/equipment/*` folders were not touched.
- `lat check` could not be executed: the `lat` CLI is not on PATH in this environment and the Lat tool interface returned no graph/check result. No `lat.md/` content was changed, so no documentation drift was introduced by this audit.
