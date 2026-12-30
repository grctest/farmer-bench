# Stage 2 — Acquisition and distinctness

**Verdict: Partially functional (source-verified).** Evidence class:
`source-verified`.

## What is checked

`buy_machine` supports new/used/lease for `skid_loader_bucket` at the published
prices with a used mint of 58 condition / 2,000 h, and a caller cannot acquire
it as a free label on the base loader.

## Trace (table)

| Element | Detail | Evidence |
|---|---|---|
| Tool | `buy_machine` (order 44, phase `M/A/E`, domain `machinery`), `lease_machine` (order 68) | source-verified |
| Schema | `fallbackArgKeysFor('buy_machine')` admits `equipmentId`, `used`, `financed`, `options`, `recommendationId`, `machineId` (ignored); closed additionalProperties | source-verified |
| Handler | `src/farmbench/tools/registry/machinery.ts` buy handler → `equipment = context.catalog.equipment.machines.find(id)`; unknown → `UNKNOWN_EQUIPMENT`; tier gate `machineTierAllowedFor` (T1 always allowed) | source-verified |
| Prices | new `purchase_price_cents` 150,000; used `used_price_cents` 75,000; lease `lease_cents_per_month` 4,000 × 12 = 48,000 (`leaseMachineCostCents`), month 1 posted and months 2–12 scheduled (`LEASE-<machineId>-2..12`) | source-verified |
| Used mint | `condition: USED_MACHINE_CONDITION` (58), `engineHours: USED_MACHINE_ENGINE_HOURS` (2000), `lastServiceEngineHours: 2000`, `resaleValueCents` via `realisticResaleValueCents(...)`; new: condition 100, hours 0, resale = cost | source-verified |
| Identity | `machineId = nextMachineId(state)`; a caller-supplied `machineId` is echoed in `ignoredArgs`, never used; duplicate check via `duplicateEquipmentAcquisition(state, equipmentId)` → `DUPLICATE_EQUIPMENT` | source-verified |
| Distinctness | the bucket is a separate `MachineState` with `equipmentId: 'skid_loader_bucket'`; the base `skid_loader` record is untouched; a caller cannot relabel a base loader as the bucket (catalog lookup on `equipmentId`) | source-verified |
| Lead | 0 days (immediate delivery) | source-verified |
| Engine mutation | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` appends the machine, debits cash (unless `cashAlreadyPosted`), records purchase basis via `recordPurchaseBasis` | source-verified |
| Fuel stamp | `loaderFuelStamp` stamps `fuelCapacityL`/`fuelTankL` = `defaultFuelCapacityL('loader')` = 70 and `winterDiesel: false` for the bucket (catalog `fuel_capacity_l` null), so a fresh bucket carries a full 70 L tank — see SLB-L2 | source-verified |
| Ledger | `buy_machine` posts `equipment` debit / `cash` credit; lease posts `rent` debit / `cash` credit month 1 and schedules 11 payments | source-verified |
| Persistence | `MachineState` in `state.machinery.machines`; `assertStateInvariants` uniqueness on machine ids | source-verified |

## Distinctness nuance (SLB-H2)

The base `skid_loader` row itself publishes `capabilities: ["construct"]`
(`src/farmbench/catalog/data/equipment.json`), and the bucket row is a
self-propelled loader-kind machine with `capabilities: ["construct"]`. The
bucket is distinguishable in the catalog (`equipmentId`), but acquisition of the
bucket does not require a loader: a construct order can be bound with the bucket
as `machineId` (see Stage 3), so the 3,000,000¢ `skid_loader` is not required to
use the 150,000¢ bucket.

## Findings

- **SLB-H2** (High) — attachment is a standalone construct machine; no loader
  required.
- **SLB-L2** (Low) — free 70 L tank on acquisition.
