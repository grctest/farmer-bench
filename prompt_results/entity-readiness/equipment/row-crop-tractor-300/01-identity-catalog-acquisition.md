# 1. Identity, catalog and acquisition

## Scope

`row_crop_tractor_300` = "Row-crop tractor (300 hp)", a T3, 300-hp, self-propelled tractor with `transport_machine`, absent from the starting fleet. Trace catalog load, validation, the three acquisition paths, the 21-day lead, the used-mint condition and the starting-fleet omission.

## Evidence matrix

| Gate | Tool / action (schema) | Engine symbol | Predicate / branch | Persisted state | Observation / alert | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|
| Catalog identity | n/a (catalog load) | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | `equipment.json` row: id `row_crop_tractor_300`, name `Row-crop tractor (300 hp)`, kind `tractor`, tier `T3`, power 300, `fuel_l_per_hour` 26, `fuel_capacity_l` 500, `capabilities:["transport_machine"]`, purchase 16,000,000, used 8,400,000, lease 360,000, lead 21 | `LoadedCatalogBundle.equipment.machines` | `get_machinery_status.equipmentCatalog` (pre-purchase) | n/a | `source-verified` (equipment.json + catalog reader) |
| Operation list | n/a | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | array includes `transport_machine`; `assertOperationCoverage` passes | — | — | — | `source-verified` |
| Machine validation | n/a | `src/farmbench/catalog/equipment.ts#validateMachine` | power > 0, working_speed positive, tractor not required to carry `required_power_hp`; `assertNoOrphanImplements` sees the 300-hp tractor as a compatible power unit | — | — | — | `source-verified` |
| Absent from starting fleet | n/a | `equipment.json.starting_fleet` | 10 rows; none is `row_crop_tractor_300`; opening `farm` therefore owns zero 300-hp tractors | `state.machinery.machines` (10 units) | `get_machinery_status.machines` omits the ID | — | `source-verified` |
| New purchase | `buy_machine` (generated schema: `equipmentId`, `used`, `options`, `financed`, aliases; `recommendationId` admitted via `DEALER_HANDLER_ARG_KEYS`) | `src/farmbench/tools/registry/machinery.ts` `machineryToolEntries` -> `buy_machine`; `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | cost 16,000,000 c; `leadTimeDays` 21; availability ordinal = day+21; `LEAD_TIME_EXCEEDS_HORIZON` past day 365; `TIER_NOT_QUALIFIED` without T3 operator; `DUPLICATE_EQUIPMENT`; `INSUFFICIENT_CASH` (standard opening cash 10,000,000 < 16,000,000; `financed: true` uses `dealer_financing`) | machine record: `condition:100`, `engineHours:0`, `lastServiceEngineHours:0`, `fullConditionValueCents:cost`, `resaleValueCents:cost`, `availableDay/availableYearIndex` (+21) | `get_machinery_status` shows owned row; `MACHINE_DELIVERED` notice via `applyDeliveryNotices` on the arrival tick | one `post`: debit `equipment` 16,000,000 / credit `cash`; `recordPurchaseBasis` tax basis | `source-verified` |
| Used purchase | `buy_machine { used: true }` | same handler; `USED_MACHINE_CONDITION` 58, `USED_MACHINE_ENGINE_HOURS` 2000; `usedMarketFullConditionBasisCents` (`machinery.ts:776`) | cost 8,400,000 c; `leadTimeDays` 0 (immediate); `fullConditionBasisCents` = `usedMarketFullConditionBasisCents(8,400,000, 58, 2000)` = 24,137,931 c (derived so the pre-haircut appraisal equals the used list price); `resaleValueCents` = `realisticResaleValueCents` = **6,300,000** | `condition:58`, `engineHours:2000`, `lastServiceEngineHours:2000` | status shows condition 58 / 2000 h | one `post`: debit equipment 8,400,000 / credit cash; NAV books **6,300,000** (F-05 implemented; day-one loss 2,100,000 c = the 25% sale haircut) | `source-verified` + `runtime-probed` |
| Lease | `lease_machine` (generated schema: `equipmentId`, `options`; `machineId` ignored) | `machineryToolEntries` -> `lease_machine`; `leaseMachineCostCents` | 360,000 c month 1 + 11 scheduled at 360,000 = 4,320,000; lead 21 days; `leased: true`; `resaleValueCents: 0`; cannot be sold/auctioned/repossessed at expiry | `leased`, `leaseExpiryYearIndex/Day`, scheduled `lease_payment` rows | status shows lease flag/expiry; `repossessExpiredLeases` at Night | debit `rent` / credit `cash` month 1 | `source-verified` |
| Lead cannot be bypassed | `get_action_capacity`, `machineCapabilityVerdict`, `availableToolsForState` | `machineDelivered` (`machinery.ts:755`) read by `capacityResourcesForState` (`scheduler/capacity.ts:385`) and `machineCapabilityVerdict` (`machine-capability.ts:256`) | undelivered unit is excluded from capacity and refused with `MACHINE_NOT_DELIVERED` | `availableYearIndex/Day` | status `delivered:false` | — | `source-verified` |
| Tier gate | `buy_machine` / `lease_machine` | `machineTierAllowedFor` (`equipment-acquisition.ts:36`) | T2/T3 require `state.machinery.operatorQualifiedTiers` or an employed worker with `equipment_training`; opening state has neither, so first acquisition returns `TIER_NOT_QUALIFIED` with `enablingTool: manage_workforce` | — | rejection payload names the enabling tool | — | `source-verified` (see F-09 note) |
| Status disclosure | `get_machinery_status` (phase `*`) | `machineryToolEntries` | owned list is state-derived; `equipmentCatalog` is the full pre-purchase catalogue (intended: pre-purchase lead times and prices) | — | both blocks published | — | `source-verified` + `runtime-probed` (F-04 documented) |

## Derived arithmetic (source-verified)

- Used purchase price: 8,400,000 c. Used NAV at mint:
  - `usedMarketFullConditionBasisCents` derives the full-condition basis so the appraisal of the minted condition/hours equals the used list price: `8,400,000 / (0.58 x (1 - 0.4)) = 24,137,931 c`.
  - `appraisalResaleCents` on that basis applies the 58% condition, 40% hours wear and the 25% sale haircut: `24,137,931 x 0.58 x 0.6 x 0.75 = **6,300,000 c**`.
  - Day-one NAV loss = **2,100,000 c** = the 25% published sale haircut (F-05 fixed).
- Opening standard cash is 10,000,000 c, so a new 16,000,000 c unit is unreachable without `financed: true`, a lease, or a used unit.
- 21-day lead ordered on day 345 resolves to ordinal 366 > 365, so `buy_machine` refuses with `LEAD_TIME_EXCEEDS_HORIZON`.

## Stage verdict

**Fully functional (source-verified, runtime-probed)** for identity, catalog load, acquisition pricing and lead enforcement. F-05 is fixed (used acquisition NAV now books at 6,300,000 c, only the 25% sale haircut). The T3 operator gate is a real, disclosed prerequisite (F-09).

## Runtime probe

`tests/unit/entity-readiness/equipment-row-crop-tractor-300-impl.test.ts` exercises `buy_machine` (used and new), `get_machinery_status` pre-acquisition catalogue disclosure and the T3 gate; all 11 tests in that file pass.
