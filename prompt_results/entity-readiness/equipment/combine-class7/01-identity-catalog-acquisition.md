# 01 — Identity, catalog and acquisition

**Stage verdict: Partially functional (source-verified).** Catalog identity,
capabilities, tier, prices, lead time, used mint and the starting fleet are all
implemented and wired; the starting `5,500,000¢` resale anchor is *not* the NAV
value the engine stamps (`825,000¢`).

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Catalog row | `combine_class7`, name `Combine (used class 7)`, `kind: combine`, `tier: T1` | `src/farmbench/catalog/data/equipment.json` `machines[combine_class7]` | source-verified |
| Operations | `harvest`, `unload_grain`, `transport_machine` listed; `EQUIPMENT_OPERATIONS` includes all three | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Loader | `parseEquipmentCatalog` loads row; `validateMachine` admits kind/tier/capability and canonical scope; `combine_class7` loads once | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#validateMachine`; `catalog/loader.ts#buildCatalogBundle` cross-refs | source-verified |
| Pricing | new 9,500,000¢, used 4,987,500¢, lease 213,750¢/month, lead 14 days, 350 bu tank, 32 L/h, 500 L tank | `equipment.json` row; `equipmentLeadTimeDays` (`#equipmentLeadTimeDays`) | source-verified |
| `buy_machine` | price from catalog; used → condition 58 / 2,000 h (`USED_MACHINE_CONDITION`, `USED_MACHINE_ENGINE_HOURS`); lead 0 for used, 14 for new; machine id from persisted sequence | `tools/registry/machinery.ts` `buy_machine` invoke; `engine/machinery.ts#USED_MACHINE_CONDITION`, `#USED_MACHINE_ENGINE_HOURS` | source-verified |
| `lease_machine` | 12-month lease at `leaseMachineCostCents(monthly, 1)`, 11 scheduled payments, lead 14, no NAV asset (leased) | `tools/registry/machinery.ts` `lease_machine`; `engine/equipment-acquisition.ts#leaseMachineCostCents` | source-verified |
| Status readout | `get_machinery_status` publishes `condition` 60, `engineHours` 4100, grounded, service clock, calibration, fuel, resale/quote; **does not publish `grainTankBu`/`grainTankCapacityBu`** | `tools/registry/machinery.ts` `get_machinery_status`; see CC7-03 | source-verified |
| NAV consumption | opening state divides the 5,500,000 anchor by condition into `fullConditionValueCents` then recomputes resale via `realisticResaleValueCents`; NAV sums `machine.resaleValueCents` | `engine/scenario.ts#buildStartingState`; `engine/scoring.ts#collectRawSums` | source-verified |
| Starting resale value | source arithmetic: 5,500,000 → appraisal = 5,500,000 × (1 − 0.6 wear − 0.2 age) × 0.75 = **825,000¢**, not 5,500,000¢ | `engine/machinery.ts#realisticResaleValueCents`; `engine/transaction-friction.ts#appraisalResaleCents` | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool | `buy_machine` (`domain: machinery`, `action: buy`, phase `M/A/E`), `lease_machine`, `get_machinery_status` (phase `*`) |
| Registration | `machineryToolEntries` (orders 43, 44, 68); no `placeholder`; provider-visible via `providerVisibleTools()` |
| Schema | provider schema derived by `fallbackArgKeysFor` + `mutationToolArgKeys`; `used`/`options`/`recommendationId` added in `DEALER_HANDLER_ARG_KEYS` (COMMON-06 resolved) |
| Handler | `buy_machine` → `applyEffects` posting `equipment`/`cash`; records `equipment_order:<key>` idempotency marker; used mints `condition: 58`, `engineHours: 2000`, `resaleValueCents` via `realisticResaleValueCents` |
| Availability | `availableToolsForState` phase filter only; tier gate `machineTierAllowedFor` (T1 always allowed) |
| Caller | direct tool call; Night `applyDeliveryNotices` announces arrival (`MACHINE_DELIVERED`) |
| Persisted state | `machine.condition`, `engineHours`, `fullConditionValueCents`, `resaleValueCents`, `grainTankCapacityBu`/`grainTankBu`, `fuelTankL`/`fuelCapacityL`, `availableYearIndex/Day` |
| Observation | `get_machinery_status` machine record; `catalogResaleAnchorCents` exposed alongside `resaleValueCents` |
| Ledger / NAV | purchase posts `equipment` debit + `cash` credit (or financed term loan); NAV sums `resaleValueCents` |
| Invariants | `engine/state/invariants-foundation.ts` bounds `condition`, `engineHours`, `resaleValueCents`, `grainTankBu ≤ grainTankCapacityBu`, combine settings bounds |
| Fixed bug confirmed | COMMON-06 (`recommendationId` in schema) present in `DEALER_HANDLER_ARG_KEYS` |

## Findings touched

- **CC7-01 (High)** — starting resale anchor 5,500,000 vs stamped 825,000.
- **CC7-03 (Medium)** — grain-tank state not observable.

## Runtime

Not probed (no operator authorization). All statements are source-verified.

