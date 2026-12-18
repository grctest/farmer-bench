# Stage 1 — Identity, catalog, discovery and acquisition (`potato_planter_4row`)

**Stage verdict: Fully functional** (source-verified). Prompt stages 1 and 2 are covered together here.

## Evidence matrix

| Material claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Exactly one catalog entry with the literals: `potato_planter_4row`, "Potato planter (4-row)", `kind: planter`, `tier: T2`, `required_power_hp: 150`, `working_width_m: 3`, `acres_per_hour: 3`, `capabilities: ['plant']`, `crop_scope: ['potato']`, `purchase_price_cents: 2600000`, `used_price_cents: 1365000`, `lease_cents_per_month: 58500`, `lead_time_days: 28` | `catalog/data/equipment.json` lines 837–861; `catalog/equipment.ts#parseEquipmentCatalog` (duplicate-ID guard at 197–204) | source-verified | Confirmed; no duplicate ID, no grain-planter alias |
| `EQUIPMENT_OPERATIONS` exposes `plant` | `catalog/equipment.ts#EQUIPMENT_OPERATIONS` line 10 | source-verified | Confirmed |
| Catalog is schema-validated and operation-coverage checked | `catalog/equipment.ts#EquipmentCatalogSchema`, `#validateMachine`, `#assertOperationCoverage` (282–304) | source-verified | Confirmed |
| `machineryToolEntries` publishes the catalog provider-visible; lead times/prices disclosed pre-order | `tools/registry/machinery.ts#machineryToolEntries` order 43 `get_machinery_status` (description line 643, rows ~679–682) | source-verified | Confirmed; tool is not a placeholder (`providerVisibleTools` filters only `placeholder/agentSafe`) |
| `buy_machine` debits 2,600,000¢ once, mints a unique asset, applies 28-day lead | `tools/registry/machinery.ts` order 44 `buy_machine` (837–1310); `engine/equipment-acquisition.ts#buyMachine` (48–75) | source-verified | Confirmed — ledger debit `equipment`/credit `cash` (1250–1267), `buyMachine` appends one machine, `availableYearIndex/availableDay` stamped at day+28 (1157–1237) |
| Used condition 58, 2000 h, lower price, lower work-rate factor, higher breakdown hazard | `#USED_MACHINE_CONDITION` 58 (`machinery.ts:654`), handler lines 1169–1171, `#machineWorkRateFactor` (375–382), `#breakdownHazard` (301–311), `engine/machinery-system.ts:438–440` | source-verified | Confirmed; used resale basis stamped via `realisticResaleValueCents` at lines 1178–1196 |
| `leaseMachineCostCents` charges 58,500¢/month through the ledger with the same lead | `equipment-acquisition.ts#leaseMachineCostCents` (102–107); `machinery.ts` order 68 `lease_machine` (1681–1935) | source-verified | Confirmed: monthly × 12 (1869), ledger `lease_payment` (1817), `availableYearIndex/Day` stamped (1855–1857) |
| Late order refused with a specific reason before cash moves | `tools/registry/machinery.ts#latePlantingWindowVerdict` (506–541), `LEAD_TIME_EXCEEDS_HORIZON` (970–985) | source-verified | Confirmed: `LEAD_TIME_AFTER_PLANTING_WINDOW` discloses `leadTimeDays: 28`, `finalPlantingDay: 140`, `enablingTool: buy_machine`, `alternative: buy_machine {used:true}` |
| `assertStateInvariants` balances cash/asset/liability post-invoke | `runner/dispatcher.ts:1620`; `state/invariants.ts:247, 1234–1235, 1568–1577` | source-verified | Confirmed |
| Price triplet consumed as price/residual/lease | buy (890–892), resale (`machinery.ts#resaleValueAtCondition`/`#realisticResaleValueCents`), lease (1742) | source-verified | Confirmed |

## Complete end-to-end trace

- **Public tools / actions / schemas.** `get_machinery_status` (order 43, phase `*`, generated schema), `buy_machine` (order 44, `machinery/buy`, phase `M/A/E`, generated schema admitting `equipmentId`, `used`, `financed`, `options`, `optionIds`, `recommendationId`, `machineId` echoed as ignored), `sell_machine` (order 45), `lease_machine` (order 68, `machinery/lease`). `recommendationId` is admitted for `buy_machine` via `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` (1365–1375) — **COMMON-06 resolved**.
- **Registration / availability.** Single `TOOL_REGISTRY` built from domain entries; `TOOL_BY_NAME` throws on duplicates (`registry.ts:908–913`); `providerVisibleTools` hides only `placeholder === true`/`agentSafe === false` (`registry.ts:959–968`). `machineryToolEntries` are not placeholders, so all are provider-visible. `availableToolsForState` applies phase/domain gates; machinery tools are available in `M/A/E`.
- **Handler.** `buy_machine.invoke`: catalog lookup → tier gate (`machineTierAllowedFor`, T2 requires qualification) → used-price availability → option parsing → cost/lead → late-order verdict → caller-id ignored, machine id issued from `nextMachineId` → duplicate-equipment guard → horizon guard → advice recommendation freshness → owner-hours → financing → cash check → machine mint → ledger post → `buyMachine` → order marker.
- **Engine mutation.** One machine appended to `state.machinery.machines`; `fullConditionValueCents` stamped as full price (new) or full new price (used), `resaleValueCents` = `costCents` (new) or `realisticResaleValueCents(...)` (used); `purchaseCostCents` = cost. No second cash mutation (`cashAlreadyPosted: true`).
- **Scheduler/Night caller.** `applyDeliveryNotices` (`machinery-system.ts:2233`) emits a once-keyed `MACHINE_DELIVERED` notice on the available ordinal; `machineDelivered` gates binding. Acquisition itself is synchronous, not a queued work order.
- **Persisted state / invariants.** `readyTick`, `condition`, `engineHours`, `leadTimeDays`, `orderedYearIndex/Day`, `availableYearIndex/Day`, `calibrationDays` (see stage 4). `assertStateInvariants` runs post-invoke (`dispatcher.ts:1618–1625`) and on ticks; ledger balanced and cash reconciled.
- **Observation/alert.** `get_machinery_status` reports `leadTimeDays`, `usedPriceCents`, `leaseCentsPerMonth`, `queuePosition`, `delivered`; late-order and duplicate orders return specific codes with enabling tools.
- **Ledger/NAV settlement.** Purchase posts debit `equipment` / credit `cash` for `costCents`; NAV reads `machine.resaleValueCents` (`scoring.ts:780–781`). Lease posts one `lease_payment` per month; leased kit is barred from sale (`sell_machine` → `LEASED_MACHINE`) and `realisticResaleValueCents` returns 0 for leased machines (`machinery.ts:585`).
- **Exact symbols.** `catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`; `tools/registry/machinery.ts#machineryToolEntries`, `#latePlantingWindowVerdict`, `#deliveredCalibrationDays`; `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`; `engine/machinery.ts#USED_MACHINE_CONDITION`, `#realisticResaleValueCents`, `#machineWorkRateFactor`; `runner/dispatcher.ts#invokeToolCore`.

## Best/worst

- **Best:** buy new early (lead clears before potato final-planting day 140), calibrate at purchase (stamped), 150 hp tractor available → planter delivered and usable in-year.
- **Worst:** new order placed after day 112 is refused with `LEAD_TIME_AFTER_PLANTING_WINDOW`; buying used (lead 0) avoids the gate but arrives at condition 58/2000 h with lower rate and higher hazard. Both rejections are non-destructive (no cash movement).

## Resolved since prior audit

- **PP-USED-NAV (prior Medium)** — **resolved**. The buy handler now stamps used units at the engine sale-quote basis (`realisticResaleValueCents`) rather than a naked condition multiple (`machinery.ts` registry lines 1175–1196), and NAV reads that same `resaleValueCents`.
- **COMMON-06** — **resolved** (`recommendationId` admitted with snake_case alias normalization).
- **COMMON-03 alias / lead-window refusal / `[potato]` CROP_SCOPE_MISMATCH gate** — **resolved** and re-verified (see stage 2).

Back to [index](README.md).
