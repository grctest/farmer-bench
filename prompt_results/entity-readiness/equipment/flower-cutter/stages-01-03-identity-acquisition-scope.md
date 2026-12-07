# Stages 1–3: identity/catalog, acquisition, crop scope and no-combine rule

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
365 days. Runtime not re-probed.

## Evidence matrix

| Field | Stage 1 identity | Stage 2 acquisition | Stage 3 scope |
|---|---|---|---|
| Public tool/action | `get_machinery_status`; `buy_machine` | `buy_machine` (`machinery.ts:820`) | `configure_machine`; activation |
| Registration & availability | catalog row; `EQUIPMENT_OPERATIONS` | `buy_machine` schema | `machineCapabilityVerdict` |
| Handler | `parseEquipmentCatalog` | `buyMachine` (`equipment-acquisition.ts:53`) | `checkMachineConfigure` (`machinery.ts:832`) |
| Engine mutation | none | appends machine, debits cash | stamps attachment |
| Scheduler/Night | none | 7-day lead | `WORK_ORDER_OPERATIONS` |
| Persisted state | `equipment.json` row | `machinery.machines[]` | `machine.configure` |
| Observation/alert | machinery status by id | purchase payload | refusal with enabling tool |
| Ledger/NAV | none | `recordPurchaseBasis` | none |
| Exact symbol | `equipment.json:749-774`; `catalog/equipment.ts:8-30` | `equipment-acquisition.ts:53-80` | `headerCoversCrop` `machinery.ts:967` |
| Evidence class | source-verified | source-verified | source-verified |

## Stage 1 — Identity, catalog and discovery

`equipment.json:749-774` defines one `flower_cutter` row:
name "Flower cutting bar and bunching wagon" (not "Flower cutting implement";
Low FC-01), kind `mower`, tier `T1`, mount `tractor`,
`required_power_hp: 55`, width 2.4 m, `acres_per_hour: 2.5`,
purchase 850000, used 450000, lease 19000, capabilities
`["harvest","cut_flowers"]`, `crop_scope: ["cut_flowers","sunflower_flowers"]`,
`lead_time_days: 7`. `cut_flowers` is in `EQUIPMENT_OPERATIONS`
(`catalog/equipment.ts:29`). The scope is exact, not a generic `any`.

The prompt's premise that no entry exists is **stale**; the post-remediation
note is correct. Also **stale** is the "FC-01 remains High" caveat:
`cut_flowers` is in `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:93`)
and `SPECIALTY_FOR_OPERATION` maps it to `flower_cutter`
(`scheduler/index.ts:258`) (Low FC-02).

## Stage 2 — Acquisition: cash, lease, lead time and used condition

`buyMachine` enforces cash (`equipment-acquisition.ts:59-64`) and appends a
unique machine (`:65-79`); lease is monthly × months (`:107-112`). The
handler applies the 7-day catalog lead to availability
(`tools/registry/machinery.ts:1143-1146`) and mints a used unit at condition
58 / 2000 h (`:1154-1156`; `machinery.ts:639`). Used condition lowers the
sale quote and raises breakdown hazard through the shared machinery helpers.

## Stage 3 — Crop scope and the no-combine-fallback rule

- `headerCoversCrop` is an exact `cropScope.includes(cropId)`
  (`machinery.ts:967-972`), so a corn/soybean/potato or oilseed `sunflower`
  order cannot inherit the flower cutter's scope.
- `flowerHarvestHeaderAllowed` (`application-constraints.ts:1478`) is called
  in `machine-capability.ts:870`, so a grain combine, corn header or generic
  mower without the flower scope is refused for a flower cut.
- `WORK_ORDER_OPERATIONS` admits `cut_flowers` (`work-orders.ts:93`) and the
  specialty maps to `flower_cutter` (`index.ts:258`), so the scheduler can
  create and qualify the order.

## Stage verdicts

| Stage | Verdict | Reason |
|---|---|---|
| 1 Identity | Fully functional | single exact-scope entry; FC-01/FC-02 are doc drift |
| 2 Acquisition | Fully functional | cash/lease/lead/used mint are live |
| 3 Scope/no-combine | Fully functional | exact scope and the flower-header gate are enforced |
