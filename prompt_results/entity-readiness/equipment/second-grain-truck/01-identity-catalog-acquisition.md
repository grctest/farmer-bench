# Stage 1 — Identity, catalog and acquisition

## Status

**Partially functional.** The truck has a distinct catalog identity, the three
acquisition prices and 7-day lead, and the used mint (condition 58, 2000 h) are
all implemented and per-unit. The only defect is economic: the used unit is
minted at a 978,750¢ resale mark against a 2,362,500¢ price (SGT-F-04).

## Evidence matrix

| Requirement | Public tool / action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| Distinct catalog ID `grain_truck_second` | (catalog row, not a tool) | Loaded by `parseEquipmentCatalog`; duplicate ids rejected; no alias table | — | — | — | 25 t payload, 0.35 L/km, 300 L, prices 4.5M / 2.3625M / 101,250, lead 7, capabilities `haul`/`unload_grain`/`transport_machine` | `get_machinery_status` lists it in `equipmentCatalog` | — | `catalog/data/equipment.json`; `catalog/equipment.ts#parseEquipmentCatalog` (source-verified) |
| Operation set | — | `EQUIPMENT_OPERATIONS` includes `haul`, `unload_grain`, `transport_machine` | — | — | — | — | — | — | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` (source-verified) |
| `validateMachine` admits the row | — | No header/tractor-mount branch applies; truck fields valid | — | — | — | `validateMachine` only rejects headers / tractor-mounted required power / non-positive speed | — | — | `catalog/equipment.ts#validateMachine` (source-verified) |
| Independent tracking | `get_machinery_status` (domain `machinery`, action `status`, phase `*`, generated schema) | domain `machinery` active when `state.machinery.machines` non-empty; no other `available` predicate | `machineryToolEntries` → `get_machinery_status` | none (read) | none | Maps every `MachineState` (so both trucks get one row each) including `condition`, `engineHours`, `payloadTons`, `fuelCapacityL`, `laidUp`, `resaleValueCents`, `calibration`, `saleQuoteCents` | Published directly; no alert | Read only | `tools/registry/machinery.ts#machineryToolEntries` (source-verified) |
| Buy new at 4,500,000¢ | `buy_machine` (`equipmentId`, optional `used`, `financed`, `options`/`optionIds`, `recommendationId`) | `machinery` domain; phase `M/A/E`; generated schema via `fallbackArgKeysFor`; `machineTierAllowedFor` T1 passes | `buy_machine` handler | `buyMachine` appends machine; `postLedgerEntry` equipment debit / cash credit; `recordPurchaseBasis`; sets `purchaseSequence` + owner hours; order marker for idempotency | Later: `applyDeliveryNotices` emits `MACHINE_DELIVERED` when `machineAvailableOrdinal` == today; binding gated by `machineDelivered` | `machineId` is engine-issued; duplicate `equipmentId` refused; duplicate id refused; `assertStateInvariants` checks unique machine ids + non-negative resale/purchase | `MACHINE_DELIVERED` notice via `applyDeliveryNotices` | Cash debited once (marker & `idempotentReplay`); NAV machinery bucket sums `resaleValueCents` | `tools/registry/machinery.ts#buy_machine`, `engine/machinery.ts#equipmentLeadTimeDays`, `engine/equipment-acquisition.ts#buyMachine` (source-verified) |
| Buy used at 2,362,500¢ | `buy_machine` with `used: true` | same; uses `used_price_cents` | same | `condition: USED_MACHINE_CONDITION (58)`, `engineHours: USED_MACHINE_ENGINE_HOURS (2000)`, `lastServiceEngineHours: 2000`, `leadTimeDays: 0`; `fullConditionValueCents = purchase_price_cents`; `resaleValueCents = realisticResaleValueCents(...) = 978,750` | same | same | same | Cash 2,362,500 debit; NAV machinery 978,750 → immediate 1,383,750 write-down (SGT-F-04) | `engine/machinery.ts#USED_MACHINE_CONDITION`, `#USED_MACHINE_ENGINE_HOURS`, `#realisticResaleValueCents` (source-verified) |
| Lease at 101,250¢/mo, 7-day lead | `lease_machine` (`equipmentId`, optional `options`) | `machinery` domain; phase `M/A/E`; generated schema | `lease_machine` handler | `leaseMachineCostCents(101250,1)` first month debit `rent`/cash; 11 scheduled `lease_payment` rows 30 days apart; `leased: true`, `condition: 100`, `purchaseCostCents: 0`; lead 7 | `finance-night`/`obligations-night#machineryLeaseNight` settles scheduled lease items; `repossessExpiredLeases` at Night | `leaseExpiryYearIndex/Day` persisted; leased kit excluded from sale/auction; resale forced 0; invariants validate lease dates | lease expiry via status/day deadline | first month rent debit now; scheduled 11; leased NAV 0 | `tools/registry/machinery.ts#lease_machine`, `engine/equipment-acquisition.ts#leaseMachineCostCents`, `engine/machinery-system.ts#repossessExpiredLeases` (source-verified) |
| Catalog start condition/hours/resale not invented | — | `grain_truck_second` is **not** in `starting_fleet`, so there is no catalog start row to read; the starting fleet only contains `grain_truck_25t` (condition 60, 6500 h, resale 2,200,000) | — | The used mint values come from the engine constants, not from a notice or the catalog | — | — | — | — | `catalog/data/equipment.json` `starting_fleet`, `engine/machinery.ts#USED_MACHINE_CONDITION` (source-verified) |
| Cash, inventory and NAV post once | `buy_machine` / `lease_machine` | same | same | `withEquipmentOrderMarker` + `equipmentOrderKey` returns `idempotentReplay` for a repeated identical order; `duplicateEquipmentAcquisition` by `equipmentId` | — | Idempotent replay does not add a second machine or ledger row | — | `scoreFarmRun` sums both trucks' `resaleValueCents` | `tools/registry/machinery.ts#buy_machine`, `engine/scoring.ts#scoreFarmRun` (source-verified) |

## End-to-end trace (summary)

1. `parseEquipmentCatalog` → `parseEquipmentCatalog` → `validateMachine` → bundle hash.
2. `buy_machine` → `buyMachine` → `recordPurchaseBasis` → `applyEffects(post)` →
   `withEquipmentOrderMarker`; ledger `equipment` / `cash`; NAV reads
   `state.machinery.machines[].resaleValueCents` in `scoreFarmRun`.
3. Lead time: `equipmentLeadTimeDays` returns 7 for this row; delivery stored as
   `availableYearIndex` / `availableDay`; binding blocks `MACHINE_NOT_DELIVERED`
   until `machineDelivered`.
4. `get_machinery_status` enumerates both units independently.

## Findings

- **SGT-F-04 (Medium):** used acquisition mints at 978,750¢ NAV against a
  2,362,500¢ purchase price.

## Assessment

Identity, catalog validation, equilibrium prices, lead time, per-unit tracking
and once-only cash/NAV posting are present. Acquisition is not fully coherent
economically for the used path; new and lease paths are bounded and consistent.
