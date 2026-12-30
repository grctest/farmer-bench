# 1. Identity, catalog and acquisition

## Scope

`grain_truck_25t` — "Grain truck + trailer (25 short tons)", kind `truck`, tier `T1`.
Verify the catalog load, operation list, `validateMachine`, `get_machinery_status`,
buy/lease price + 7-day lead, used mint (condition 58 / 2000 h) and the 2,200,000¢
starting resale consumed by NAV.

## Evidence matrix

| Stage gate | Public tool / symbol | Exact schema / source | Handler | State mutation | Observation / ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| Catalog row | `src/farmbench/catalog/data/equipment.json` (`grain_truck_25t`) | `MachineSchema` in `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | `loadEquipmentCatalog` / `parseEquipmentCatalog` | none (load-time) | — | source-verified |
| Operations | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | includes `haul`, `unload_grain`, `transport_machine` | `assertOperationCoverage` | — | — | source-verified |
| Validate | `src/farmbench/catalog/equipment.ts#validateMachine` | `kind: truck`, `mount: self_propelled`, `power_hp: null`, `crop_scope: []`, `lead_time_days: 7`, `fuel_l_per_km: 0.35`, `payload_tons: 25`, `fuel_capacity_l: 300` | `parseEquipmentCatalog` | — | — | source-verified |
| Status readout | `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:645`) | `machines[]`: `condition`, `engineHours`, `payloadTons`, `resaleValueCents`, `hoursUntilService`, `odometerKm`, `leased`, `laidUp`, `calibration` | `machineryToolEntries` | read-only | publishes condition 60 / 6500 h / 25 t / 2,200,000 anchor | source-verified |
| Buy new | `buy_machine` (`machinery.ts:874`) | `purchase_price_cents: 4_000_000`, `lead_time_days: 7`; `used` optional | `buyMachine` (`equipment-acquisition.ts#buyMachine`) + `applyEffects` | `machinery.machines.push`, `equipment` debit / `cash` credit, `finance.cashCents` recomputed from ledger | `ledger` + `finance` + NAV | source-verified |
| Buy used | `buy_machine` (`used: true`) | `used_price_cents: 2_100_000`; `leadTimeDays = 0` | same | mints `condition: USED_MACHINE_CONDITION (58)`, `engineHours: USED_MACHINE_ENGINE_HOURS (2000)` | used resale = `realisticResaleValueCents(..., 58, clock)` | source-verified |
| Lease | `lease_machine` (`machinery.ts:1802`) | `lease_cents_per_month: 90_000`, `MACHINE_LEASE_MONTHS = 12`, `equipmentLeadTimeDays = 7` | `leaseMachineCostCents` | 12 monthly payments, `leased: true` | lease lead + expiry stamps | source-verified |
| Lead time | `equipmentLeadTimeDays` (`machinery.ts:663`) | catalog `lead_time_days: 7`; new order beyond horizon refused `LEAD_TIME_EXCEEDS_HORIZON` | `buy_machine`/`lease_machine` | `availableDay/availableYearIndex` | `machineDelivered` gate | source-verified |
| Starting fleet | `buildStartingState` (`src/farmbench/engine/scenario.ts`) | opening row `condition: 60, engine_hours: 6500, resale_value_cents: 2_200_000` | `withRecomputedResale` | `fullConditionValueCents = round(2_200_000*100/60) = 3_666_667` | NAV sums `machine.resaleValueCents` (`scoring.ts:862`) | source-verified |

## Trace

1. `parseEquipmentCatalog` validates the `EquipmentCatalogSchema`, rejects duplicate ids,
   then calls `validateMachine` for the row. `validateMachine` imposes no extra constraint
   on a `truck` (it only special-cases `header`/`tractor` mount rules and `working_speed_kph > 0`),
   so the truck passes. `assertOperationCoverage` is satisfied (`haul`, `unload_grain` and
   `transport_machine` are covered).
2. `get_machinery_status` maps `condition`, `engineHours`, `payloadTons` (from the catalog row),
   `resaleValueCents`, `fullConditionValueCents`, `saleQuoteCents` and calibration state.
3. `buy_machine` uses `equipment.purchase_price_cents` (4,000,000), rejects an over-horizon
   lead with `LEAD_TIME_EXCEEDS_HORIZON`, issues a persisted id (`nextMachineId`), and posts
   one balanced `equipment`/`cash` entry via `applyEffects`. A used purchase is priced at
   `used_price_cents` (2,100,000) and minted at condition 58 / 2000 h with `leadTimeDays: 0`
   (used listings are immediate, distinct from the new 7-day lead).
4. `lease_machine` prices 12 payments from `leaseMachineCostCents` (90,000 × 12) and uses the
   same 7-day catalog lead.
5. The opening-fleet `resale_value_cents` 2,200,000 is consumed as a condition-adjusted anchor:
   `buildStartingState` divides it by condition to get `fullConditionValueCents = 3,666,667`
   and re-prices `resaleValueCents` through `withRecomputedResale` → `realisticResaleValueCents`.
   NAV (`scoreFarmRun` → `computeNav` → `state.machinery.machines.reduce(resaleValueCents)`)
   therefore books the engine quote, not the catalog anchor.

## Reachability, settled and durable

- Exposed: one registry entry per tool (grep shows single occurrences for `get_machinery_status`,
  `buy_machine`, `lease_machine`, `sell_machine`).
- Reachable: `get_machinery_status` is `phase: '*'`; `buy_machine`/`lease_machine` are
  `M/A/E` and admitted in the machinery domain.
- Settled: `buyMachine` records the purchase basis (`recordPurchaseBasis`), and NAV reads the
  persisted `resaleValueCents`; the starting 2,200,000 anchor is not a dead notice.

## Status

- Evidence: `source-verified`; runtime not probed.
- Outcome: **Fully functional** for identity/acquisition.
- Cross-cutting finding: **F-GT-08** (opening resale marks 165,000¢ because hours are counted
  as age as well as wear; the 2,200,000 anchor is consumed but is not the NAV figure).
- Note: used purchases are immediate (`leadTimeDays = 0`), not 7-day; the 7-day lead applies
  to new purchases and leases per the catalog.

