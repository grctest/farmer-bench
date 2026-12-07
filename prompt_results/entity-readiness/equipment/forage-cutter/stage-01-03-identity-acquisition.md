# Stages 1-3: identity/acquisition, crop scope and compatibility, field conditions

Entity `forage_cutter`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 1 - Identity, catalog and discovery

Catalog row: `mower`, T1, tractor mount, 75 hp required, 4.6 m, 5.5 ac/h, capabilities
`harvest`/`terminate_cover`/`mow_forage`/`rake_forage`, crop scope `[alfalfa, cover_mix]`,
1,200,000c new / 630,000c used / 27,000c/month lease, 7-day lead
(source-verified: `src/farmbench/catalog/data/equipment.json:716-747`).
All four operations are published (`src/farmbench/catalog/equipment.ts:8-30`), ids are
de-duplicated (`:198-204`) and the status tool publishes the row
(`src/farmbench/tools/registry/machinery.ts:667-684`).

| Claim | Evidence | Class |
|---|---|---|
| Literals incl. 5.5 ac/h, crop scope, prices, lead 7 | equipment.json:716-747 | source-verified |
| Four operations published | catalog/equipment.ts:8-30 | source-verified |
| One entry / duplicate guard | catalog/equipment.ts:198-204 | source-verified |

Stage result: **fully functional**.

## Stage 2 - Acquisition: cash, lease, lead, used condition

`buy_machine` charges the catalog price, applies the 7-day lead, stamps availability, and
refuses an order that cannot arrive inside the horizon
(`src/farmbench/tools/registry/machinery.ts:879-882,961-974,1142-1222`). Used units mint at
condition 58 / 2,000 h with lead 0 (`:857-882,1154-1156`). `lease_machine` debits month 1
and schedules 11 more with the same lead (`:1688-1824`).

| Claim | Evidence | Class |
|---|---|---|
| 7-day lead and horizon refusal | registry/machinery.ts:882,961-974,1181-1222 | source-verified |
| Used mint 58 / 2000 h | registry/machinery.ts:1154-1156 | source-verified |
| Lease debit/schedule | registry/machinery.ts:1714-1824 | source-verified |

Stage result: **fully functional**.

## Stage 3 - Work enabled, crop scope and compatibility

For `mow_forage`, `rake_forage`, `terminate_cover` and headerless `harvest`, the scheduler
resolves the bound implement's `crop_scope` and refuses a crop it does not cover with
`CROP_SCOPE_MISMATCH` and an `enablingTool` (`src/farmbench/engine/scheduler/machine-capability.ts:514-557`).
Attach is 0.5 h and 8 kph travel (`src/farmbench/engine/machinery.ts:761,766,942-957`).

| Claim | Evidence | Class |
|---|---|---|
| Crop scope enforced at activation for the four ops | machine-capability.ts:519-556 | source-verified |
| Attach/travel accrual | machinery.ts:761,766,942-957 | source-verified |

A corn/soybean/potato mow order is therefore refused before work, not merely warned.
Double-booking is prevented by bound-machine checks in the scheduler and the sale/auction
`MACHINE_IN_USE` guards (`machinery-auction.ts:55-57`). Stage result: **fully functional**.

## Stage 4 - Best/worst field conditions

Weather multipliers x2.5 mud / x1.6 frozen / x1.5 forced (`src/farmbench/engine/machinery.ts:173-216`);
grounding at condition < 40 (`:636,705-707`); work rate 1 at >= 70, 0.8-0.9 at 40-69,
0 below (`:374-381`); cold-season wear factor `COLD_WEAR_MULTIPLIER` (4) vs 0.5 in season
(`src/farmbench/engine/machinery-system.ts:449-451`). A three-day dry window is a published
read (`src/farmbench/engine/forage.ts:1208-1220`).

| Claim | Evidence | Class |
|---|---|---|
| Weather multipliers | machinery.ts:204-215 | source-verified |
| Grounding/rate | machinery.ts:374-381,705-707 | source-verified |
| Cold-season factor | machinery-system.ts:449-451 | source-verified |
| Dry cutting window helper | forage.ts:1208-1220 | source-verified |

**Gap (FC-02)** cold-wear drift. Stage result: **mostly functional**.
