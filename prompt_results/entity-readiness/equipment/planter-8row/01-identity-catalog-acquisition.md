# Stage 1 — Identity, catalog and acquisition (`planter_8row`)

**Stage verdict: Fully functional.** (Economic caveat PL8-USED-NAV is tracked separately; the loop itself is wired.)

## Complete trace

| Layer | What the source does | Exact symbol | Evidence class |
|---|---|---|---|
| Exposed | One registry entry per tool; duplicate tool names throw at module load. `buy_machine` (order 44), `sell_machine` (45), `lease_machine` (68), `get_machinery_status` (43). | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME` (throws `duplicate tool name in registry`); `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | source-verified |
| Catalog | `planter_8row`: name "Planter (8-row)", kind `planter`, tier T1, mount `tractor`, `required_power_hp 75`, `working_width_m 6.1`, `acres_per_hour 5`, `capabilities ['plant']`, `purchase_price_cents 1800000`, `used_price_cents 945000`, `lease_cents_per_month 40500`, `lead_time_days 0`, `implement_weight_kg 2800`. `plant` is in `EQUIPMENT_OPERATIONS`. Loader rejects duplicate ids, unknown starting-fleet refs, orphan implements and uncovered operations. | `src/farmbench/catalog/data/equipment.json#machines[planter_8row]`, `#starting_fleet`; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#validateMachine`, `#assertNoOrphanImplements`, `#assertOperationCoverage` | committed-artifact + source-verified |
| Reachable | `buy_machine` phase `M/A/E`, no hidden prerequisite; `availableToolsForState` filters by phase/domain only (machinery domain active whenever the fleet exists). | `src/farmbench/tools/registry.ts#availableToolsForState`; `src/farmbench/tools/registry/machinery.ts#buy_machine` | source-verified |
| Executed | Buy validates equipment id, tier qualification, used availability, factory options, idempotent replay marker, lead-time horizon and cash; issues machine id from persisted issued-id set; `buyMachine` adds the machine once with `cashAlreadyPosted` so cash is not debited twice. New planter stamped calibrated at delivery; used planter stamped condition 58 / 2,000 h with realistic resale basis. | `src/farmbench/tools/registry/machinery.ts#buy_machine` (lines 837–1281), `#deliveredCalibrationDays`, `#kitCalibrationDays`; `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | source-verified |
| Effective | Implement available immediately (0-day lead); `get_machinery_status` publishes catalog capacity (6.1 m, 5 ac/h), prices, condition and full/condition resale basis. | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` (lines 638–822) | source-verified |
| Observable | Observation and status disclose lead time, prices, queue position, `delivered`, condition, resale and option stamps; rejection codes are specific (`UNKNOWN_EQUIPMENT`, `USED_UNAVAILABLE`, `TIER_NOT_QUALIFIED`, `INSUFFICIENT_CASH`, `DUPLICATE_MACHINE`, `LEAD_TIME_EXCEEDS_HORIZON`). | `src/farmbench/tools/registry/machinery.ts#buy_machine`, `#get_machinery_status` | source-verified |
| Settled | One balanced `equipment`/`cash` posting at purchase; owner hours via wellbeing seam; purchase basis recorded for tax. Lease charges `leaseMachineCostCents(monthly, months)` once per month with 11 scheduled payments. | `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents`, `#buyMachine`; `src/farmbench/engine/tax.ts#recordPurchaseBasis` (call site); `src/farmbench/tools/registry/machinery.ts#lease_machine` | source-verified |
| Durable | `assertStateInvariants` runs on post-invoke state in the dispatcher and on `runTick`; machine ids are unique in the twelve-id collection sweep. | `src/farmbench/runner/dispatcher.ts:1620`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |

## Evidence matrix

| Claim | Source | Class | Result |
|---|---|---|---|
| Exactly one `planter_8row` entry, 1,800,000/945,000/40,500¢, 0-day lead | `equipment.json`, `parseEquipmentCatalog` | committed-artifact + source-verified | Pass |
| T1 planter, `plant`, 75 hp, 6.1 m, 5 ac/h | `equipment.json`, `EQUIPMENT_OPERATIONS` | committed-artifact + source-verified | Pass |
| Used unit condition 58 / 2,000 h; fleet unit condition 65 / 1,000,000¢ anchor | `buy_machine` (lines 1165–1196), `scenario.ts:587–640` | source-verified | Pass |
| Buy/lease debit cash once and make the implement immediately available | `buyMachine` (`cashAlreadyPosted`), `lease_machine` | source-verified | Pass |
| Provider schema admits `recommendationId` | `input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` | source-verified | Pass (COMMON-06 resolved) |
| No shadow/duplicate registration | `TOOL_BY_NAME` throws on duplicate | source-verified | Pass |

## Stage findings

- **PL8-USED-NAV (Medium):** used purchase NAV ≈ 391,500¢ against 945,000¢ paid (see `findings-and-fixes.md`). This is an economic-basis caveat, not a broken acquisition loop.
- No Critical/High wiring defect in this stage.

Runtime behavior not re-probed.
