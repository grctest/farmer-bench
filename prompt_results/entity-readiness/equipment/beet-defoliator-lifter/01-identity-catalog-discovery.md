# 1. Identity, catalog and discovery

## Scope

The catalog ID `beet_defoliator_lifter`, display name `Beet defoliator + lifter set`: class `specialist` T3, 200 hp, 3 m, 2.5 ac/h, sole operation `harvest`, crop scope `[sugar_beet]`, cash price 8500000¢, secondary value 4462500¢, lease figure 191250¢, 42-day lead. Verify `parseEquipmentCatalog` loads exactly one entry with those literals, `EQUIPMENT_OPERATIONS` exposes `harvest`, and `machineryToolEntries` publishes it provider-visible. Check no duplicate or alias collapses it into the potato lifter or a generic combine, and the price triplet is consumed as price/residual/lease.

## Evidence matrix

| Check | Symbol / location | Evidence class | Result |
|---|---|---|---|
| Exactly one catalog row with the literals | `src/farmbench/catalog/data/equipment.json` 891–925 | source-verified | Pass — id `beet_defoliator_lifter`, name `Beet defoliator + lifter set`, kind `specialist`, tier `T3`, mount `tractor`, `required_power_hp: 200`, `power_hp: null`, `working_width_m: 3`, `working_speed_kph: null`, `acres_per_hour: 2.5`, `purchase_price_cents: 8500000`, `used_price_cents: 4462500`, `lease_cents_per_month: 191250`, `capabilities: ["harvest"]`, `crop_scope: ["sugar_beet"]`, `lead_time_days: 42`, `grain_tank_bu: null`, `fuel_capacity_l: null` |
| `parseEquipmentCatalog` loads it | `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` 191 | source-verified | Pass — duplicate-machine and duplicate-id checks run for every row; the row validates (`required_power_hp` present for a tractor mount; no positive-speed rule violated because `working_speed_kph` is null) |
| `EQUIPMENT_OPERATIONS` exposes `harvest` | `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` 8 (entry 17) | source-verified | Pass — `harvest` is published and `assertOperationCoverage` sees a tractor implement chain for it |
| Orphan-implement check passes (200 hp tractor must exist) | `assertNoOrphanImplements` (`equipment.ts`) + `row_crop_tractor_300` catalog row | source-verified | Pass — the tractor fleet includes ≥200 hp power units, so the 200 hp requirement is satisfiable |
| `machineryToolEntries` publishes it provider-visible | `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` 641; `get_machinery_status` 645 | source-verified | Pass — `get_machinery_status` iterates the catalog, so the row (with `leadTimeDays`, prices, `cropScope`, `capabilities`) is on the provider surface; `isAgentAdmitted` at `tools/registry.ts` admits both |
| No duplicate / alias collapse | `equipment.json` has one id; no alias registration maps the id; `TOOL_NAME_ALIASES` only aliases tool names, not equipment ids | source-verified | Pass — no second row with `beet`/`lifter` equipment id exists besides this one |
| Price triplet consumed as price/residual/lease | `buy_machine` (`tools/registry/machinery.ts` 874) uses `purchase_price_cents` / `used_price_cents`; `resaleValueAtCondition` (`engine/machinery.ts` 493) uses `fullConditionValueCents` (= new price) and condition; `lease_machine` (`tools/registry/machinery.ts` 1802) reads `lease_cents_per_month` | source-verified | Pass — but see BEET-05 for the used-price/residual mismatch |
| Lead time exposed to acquisition and refusal | `equipmentLeadTimeDays` (`engine/machinery.ts`) → `availableYearIndex/Day` stamps and `liftingWindowRefusal` | source-verified | Pass (the *refusal* has the year-index bug — BEET-03) |
| Weight/units/ids all integer cents | price 8,500,000; used 4,462,500; lease 191,250 | source-verified | Pass |

## End-to-end trace

- **Public tool/action**: `get_machinery_status` (`action: 'status'`), `buy_machine` (`action: 'buy'`), `lease_machine` (`action: 'lease'`), `configure_machine` (`action: 'configure'`).
- **Schema**: `get_machinery_status` accepts the shared action/cursor keys; `buy_machine` accepts `equipmentId`, `used`, `financed`, `options`, `cropId`, `recommendationId`, `machineId` (the last three admitted through `DEALER_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` 1560); `lease_machine` accepts `equipmentId` + options.
- **Registration**: `machineryToolEntries` → `TOOL_REGISTRY` → uniqueness enforced by `TOOL_BY_NAME` construction; admission by `isAgentAdmitted`; export via `exportToolSchemas` (`tools/registry.ts` 1208).
- **Availability predicate**: `availableToolsForState` (`tools/registry.ts` 1092) filters by phase (`get_machinery_status` phase `*`, always available; buy/lease `M/A/E`), admission, and prerequisites.
- **Handler**: `get_machinery_status` (645) / `buy_machine` (874) / `lease_machine` (1802).
- **Engine mutation**: catalog truth only — no handler-side price literal; the catalog row is read from the passed catalog context.
- **Persisted state**: `state.machinery.machines[]`, `state.catalog` in the run context.
- **Observation**: catalog row plus per-machine `resaleValueCents`, `condition`, `hoursUntilService`, `odometerKm`, `grounded`, `delivered`, `leased`, `laidUp`, `coldStartRiskPct`, calibration stamps.
- **Ledger/NAV**: purchase/lease debits (stage 02); catalog `purchase_price_cents` is the NAV basis (`fullConditionValueCents`).
- **Invariants**: `assertStateInvariants` runs after the call from the dispatcher (`runner/dispatcher.ts:1660`) and at tick close (`engine/tick.ts` 83).
- **Exact source symbols**: `parseEquipmentCatalog`, `EQUIPMENT_OPERATIONS`, `machineryToolEntries`, `resaleValueAtCondition`, `equipmentLeadTimeDays`.

## Verdict

**Fully functional** for identity, discovery and exposed catalog truth. The only defect in this stage is downstream: the acquisition gates that read the 42-day lead (BEET-03, BEET-04) and the used-price basis (BEET-05).
