# Stage 1 — Identity, catalog and acquisition

**Status: pass (with one acquisition defect, F-TANK-01).**
Evidence class: `source-verified`.

## What exists

| Claim | Source | Result |
|---|---|---|
| Exactly one `bulk_tank` catalog row | `src/farmbench/catalog/data/equipment.json:973` | One entry; duplicate-id sweep in `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` (line 191) rejects duplicates. |
| Display name "Bulk milk tank (2000 L)" | equipment.json:975 | Matches. |
| `kind: specialist`, `tier: T1`, `capabilities: ["construct"]` | equipment.json:977-989 | Matches the prompt's "specialist T1 `construct` asset". |
| New / used / lease prices | equipment.json:985-987 | `2,200,000` / `1,100,000` / `50,000` cents. |
| 14-day lead | equipment.json:997 | `lead_time_days: 14`. |
| Published capacity | equipment.json:992 | `milk_capacity_l: 2000`. |
| Used purchase condition 58, 2000 h | `src/farmbench/engine/machinery.ts:643-646` (`USED_MACHINE_CONDITION`, `USED_MACHINE_ENGINE_HOURS`) | Confirmed; `buy_machine` stamps them at `src/farmbench/tools/registry/machinery.ts:1212-1215`. |
| One registry entry, machinery domain, M/A/E | `machineryToolEntries` `buy_machine` (`order 44`, `domain: 'machinery'`, `phase: 'M/A/E'`) and `lease_machine` (`order 68`) | Single entry each. |
| Specialist-domain gating | `machineTierAllowedFor` (`src/farmbench/engine/equipment-acquisition.ts:34`) | T1 is admitted without a tier gate (only T2/T3 gate on `equipment_training`). |
| Cash posted once | `buy_machine` posts one `equipment`/`cash` ledger pair then calls `buyMachine` with `cashAlreadyPosted: true` (`src/farmbench/engine/equipment-acquisition.ts:49`) | Single debit. |
| Idempotency | `equipmentOrderKey` marker consulted before writing (`src/farmbench/tools/registry/machinery.ts:956-1000`) | Repeat identical order returns the stored machine. |
| Duplicate catalog acquisition | `duplicateEquipmentAcquisition` (`src/farmbench/tools/registry/machinery.ts:600`) | Second `buy_machine`/`lease_machine` of `bulk_tank` is refused `DUPLICATE_EQUIPMENT`; no duplicate catalog entry can be created. |
| Lease never becomes a free asset | `lease_machine` sets `leased: true`, `resaleValueCents: 0`, `purchaseCostCents: 0`, schedules 11 further payments, expiry stamped | `sell_machine` refuses `LEASED_MACHINE`; `repossessExpiredLeases` removes it at expiry. |
| Lead-time activation | `availableYearIndex`/`availableDay` stamped; `machineDelivered` gates binding | Tank cannot be bound before day 15 (14-day lead) after a day-1 order. |
| Lead beyond horizon refused | `LEAD_TIME_EXCEEDS_HORIZON` guard in `buy_machine` and `lease_machine` | Cannot accept an order that can never arrive. |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | 1 catalog row, 1 `buy_machine`, 1 `lease_machine`, schema admits `used`/`equipmentId`/`options`/`recommendationId`. |
| Reachable | Pass | Opening cash must cover 2,200,000 (or 50,000 lease month-1); no hidden state. |
| Executed | Pass | Real ledger post + machine append + lead stamps. |
| Effective | Pass | Cash, fleet, NAV and delivery date all change from persisted truth. |
| Observable | Pass | Response returns machine id, price, lead, delivery, queue position. |
| Recoverable | Partial | `cancel_machine_order` exists for undelivered orders; a delivered leased tank has no voluntary return path (see F-TANK-04). |
| Settled | Pass | `equipment`/`cash` posted once; `recordPurchaseBasis` stamps cost. |

## Trace

`buy_machine` (`src/farmbench/tools/registry/machinery.ts:874`) →
`equipmentLeadTimeDays` (`src/farmbench/engine/machinery.ts:661`) →
`applyEffects` ledger post → `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:49`) →
`recordPurchaseBasis` (`src/farmbench/engine/tax.ts`) → machine appears in
`state.machinery.machines` → `machineDelivered` gates `manage_dairy bind_tank`
(`bulkTankServiceable`, `src/farmbench/engine/dairy-operations.ts:514`).

## Findings

- **F-TANK-01 (High):** a newly bought/leased tank carries no `calibrationDays`
  entry because `deliveredCalibrationDays`
  (`src/farmbench/tools/registry/machinery.ts:336`) only maps
  `plant`/`spray`/`harvest` capabilities; the tank's only capability is
  `construct`. `calibrationOverdue('thermostat', undefined, ordinal)` therefore
  reads overdue from day 0, and `bulkTankCoolerCapacityCPerTick` multiplies the
  cooler by `THERMOSTAT_LAPSE_CAPACITY_FACTOR` (0.6). The acquisition response
  does not publish that initial state. See findings-and-fixes.md.
- **F-TANK-09 (Low):** `BULK_TANK_CAPACITY_L` is a second hard-coded 2000 L
  authority beside the catalog `milk_capacity_l` (used in `bind_tank` response
  and `finalizeHerdTick`).
