# Verification — skid loader (`skid_loader`)

## Evidence classes used

| Class | Count in this audit | Meaning |
|---|---|---|
| source-verified | 100% of stage rows | Direct read of current `src/farmbench/**` at the cited file/line. |
| committed-artifact | catalog rows, `lat.md/*.md`, `README.md`, `CHANGELOG.md` | Dated design/catalog evidence, not runtime proof. |
| runtime-probed | 0 | No dispatcher or engine call was executed. |
| historical | 0 used as proof | Prior audit folders were not consulted for status. |

## What was read

- `lat.md/*.md` (all non-test top-level design docs), root `README.md` and `CHANGELOG.md`, with `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` treated as the implementation map; `plans/` and `deferred/` were not used for status.
- Catalog rows for `skid_loader` (`equipment.json:412-437`), `catalog/equipment.ts`, and the sibling loader/grain-handling catalogs where a truck action depends on them.
- `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/equipment-acquisition.ts`, `engine/calibration.ts`, `engine/crop-haul.ts`, `engine/dairy-operations.ts`, `engine/scheduler/*`, the machinery tool registries and `engine/observe*.ts`, `engine/tick.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`.

## What was NOT re-probed

- No `bun test`, no full `lat check` chain, no live model provider, no public-dispatcher call (explicit operator authorization not given).
- No fixed-seed 365-day run; profitability and technical reachability of a specific tool path remain unverified at runtime.
- Stale or absent symbols are reported as findings, not repaired; source, tests, catalogs, config and `lat.md/` were not modified.

## Symbol presence check (source-verified)

| Named symbol | Present at current source | Live caller found |
|---|---|---|
| `parseEquipmentCatalog` / `EQUIPMENT_OPERATIONS` / `validateMachine` | yes (`catalog/equipment.ts:169-245`) | yes, `parseEquipmentCatalog` calls `validateMachine` (`:189`) |
| `applyMachineWear` / `weatherWearMultiplier` / `breakdownHazard` | yes (`engine/machinery.ts:152-276`) | yes, `machinery-system.ts:382-395` |
| `machineGrounded` / `GROUNDED_CONDITION` | yes (`:508-509,578-580`) | yes, `machine-capability.ts`, `machinery-system.ts:436-447` |
| `machineFuelBurnL` / `machineHoursUntilService` / `machineMaintenanceCostCents` | yes (`:1280-1304,213-229`) | yes, `machinery-system.ts:347,1724-1799` |
| `buyMachine` / `leaseMachineCostCents` / `sellMachine` | yes (`equipment-acquisition.ts:53-112`) | yes, `machinery.ts:1302,1762,1601` |
| `checkMachineConfigure` / `repairDowntimeDays` / `repairQuoteCents` / `repairNetNavCents` | yes (`machinery.ts:701-794,824-920`) | yes, configure/repair registries |
| `resaleValueAtCondition` / `realisticResaleValueCents` / `auctionRealisedGrossCents` / `auctionSettlement` | yes (`:400-492,1560-1616,1711-1730`) | yes, `machinery.ts:1543-1545`, `machinery-auction.ts:199-260` |
| `CALIBRATION_KINDS` / `CALIBRATION_INTERVAL_DAYS` | yes (`calibration.ts:45-95`) | yes, calibrate handler and consequence paths |
| `coldStartFailureRisk` / `machineColdExposureLossPct` | yes (`machinery.ts:1307-1348`) | yes, `machinery-system.ts:317-320,1683-1703` |
| `createMachinerySystem` / `applyMachineLayUp` / `runScheduledMaintenance` / `MACHINE_LAY_UP_COST_CENTS` | yes (`machinery-system.ts:217,1541,1724,1455`) | yes, Night phase `:515-524` |
| `storageCapacityAvailable` / `safeStorageMoisture` / `dieselQuoteCentsPerL` | yes (`storage-logistics.ts:371`, `drying.ts:91`, `machinery.ts:1152`) | yes |
| `buildObservation` / `runTick` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | yes | yes, `tick.ts:99-104` |

## Stale claims corrected

- **config-obs (Medium)** — Configured state is written but not published by `get_machinery_status`
- **struct-spread (Medium)** — Structure repair requires a completed loader construct order but not the loader's condition
- **odom-drift (Low)** — Design doc says the 500 km odometer is realism-only; source runs it in every ruleset
- **auction-fee (Low)** — The 7,500¢ fee is charged on a failed settlement, not when relisting

## Verdict recap

- Overall: **Partially functional**
- Technical support: **Partially functional (0-day acquisition, loader-family fuel stamp, construct work orders and the `repair_structure` consumer are live; attachment/config observability and the structure-gate seam have gaps)**
- Economic result: **Not verifiable from source alone; structure-resale benefit requires a probe**
