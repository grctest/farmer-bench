# 01 — Identity, catalog and acquisition

## Verdict

**Fully functional (source-verified)** for catalog identity, acquisition cash,
lead time and used-market condition. One documentation/NAV drift finding
(PTS-60-13) and one repeatability note (PTS-60-14). Not runtime-probed.

## Evidence matrix

| Requirement | Source | Result | Evidence |
|---|---|---|---|
| Exactly one `sprayer_pull_60ft` entry | `src/farmbench/catalog/data/equipment.json` machines[?] | `id: sprayer_pull_60ft`, name "Pull-type sprayer (60 ft)", `kind: sprayer`, `tier: T1`, `mount: tractor`, capabilities `["spray"]` | source-verified |
| `parseEquipmentCatalog` rejects duplicate IDs and bad starting refs | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | duplicate-id throw + starting-fleet existence check + `assertNoOrphanImplements` + `assertOperationCoverage` | source-verified |
| `spray` is a defined operation | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | `'spray'` present | source-verified |
| Prices / lead | equipment.json | new 2,200,000¢, used 1,155,000¢, lease 49,500¢/mo, `lead_time_days: 7` | source-verified |
| Power / geometry | equipment.json | `required_power_hp: 75`, `working_width_m: 18.3`, `acres_per_hour: 7`, `fuel_l_per_hour: null`, `fuel_capacity_l: null` | source-verified |
| Used unit condition/hours | `src/farmbench/tools/registry/machinery.ts#buy_machine` | `USED_MACHINE_CONDITION = 58`, `USED_MACHINE_ENGINE_HOURS = 2000`, `used` lead = 0 | source-verified |
| Starting fleet unit | equipment.json `starting_fleet` | `machine_id: sprayer_pull_60ft`, `condition: 60`, `engine_hours: null`, `resale_value_cents: 800000` | source-verified |
| Starting NAV | `src/farmbench/engine/scenario.ts#buildStartingState` + `machinery.ts#withRecomputedResale` | full basis 1,333,333; persisted resale 600,000 after 25% haircut | source-verified (PTS-60-13) |
| `buyMachine` debits once | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | `cashAlreadyPosted` path avoids double debit; `cashCents` reduced once, `recordPurchaseBasis` stamped | source-verified |
| Purchase idempotency | `buy_machine` (`orderPrefix` replay marker) | replay of the same order/day returns the existing machine with `idempotentReplay: true` | source-verified |
| Lead time delays binding | `machinery.ts#machineDelivered`, `#machineAvailableOrdinal`; `buy_machine` stamps `availableYearIndex/Day` | machine cannot be bound until ordinal reached | source-verified |
| Lead-time horizon guard | `buy_machine` | `LEAD_TIME_EXCEEDS_HORIZON` when arrival > day 365 | source-verified |
| Lease pricing / cash | `lease_machine` + `equipment-acquisition.ts#leaseMachineCostCents` | 12 months, month 1 due now, 11 scheduled, `monthly × months` | source-verified |
| Duplicate acquisition | `machinery.ts#duplicateEquipmentAcquisition` | second unit of the same `equipmentId` refused | source-verified (PTS-60-14) |
| Tier gating | `equipment-acquisition.ts#machineTierAllowedFor` | T1 allowed without training | source-verified |

## Trace

`buy_machine` (`machineryToolEntries`, order 44) → validates catalog row and
tier → computes cost + options → derives `leadTimeDays = used ? 0 :
equipmentLeadTimeDays(equipment)` (7) → mints a persisted id via `nextMachineId`
(caller ids ignored) → posts ledger `equipment` debit / `cash` credit →
`buyMachine` adds the machine (asset side only) → stamps
`availableYearIndex/Day`. Delivery is enforced at binding through
`machineCapabilityVerdict` → `machineDelivered`; `applyDeliveryNotices` Night
pass posts the `MACHINE_DELIVERED` notice.

`lease_machine` (`machineryToolEntries`, order 68) → same id discipline →
`leaseMachineCostCents(baseMonthly + optionShare, 1)` posts month 1, schedules
the remaining 11 → `leaseExpiryYearIndex/Day`; leased machines carry
`resaleValueCents 0` (`realisticResaleValueCents` returns 0 when `leased`).

## Findings

- **PTS-60-13 (Low)** — The opening sprayer's catalog anchor is 800,000¢ at
  condition 60, but `buildStartingState` + `withRecomputedResale` persists
  600,000¢ (25% used-sale haircut). The committed acceptance test
  `tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts`
  expects 800,000¢ and therefore contradicts the current source.
- **PTS-60-14 (Low)** — `duplicateEquipmentAcquisition` blocks a second
  acquisition of the same equipment id while any unit is owned; since the
  opening fleet already owns `sprayer_pull_60ft`, a second sprayer can only be
  bought after the first is sold.

## Regression scenarios

- Positive: buy new `sprayer_pull_60ft` on day 10 → `availableDay = 17`, cash
  debited exactly 2,200,000¢ once, binding refused before day 17 and accepted on
  day 17.
- Negative: buy used `sprayer_pull_60ft` → condition 58, engineHours 2000,
  immediate delivery; a replay of the same call returns the same `machineId`
  and no second cash debit.

