# Stages 1-3: identity/acquisition, kit compatibility, field conditions

Entity `lime_capable_spreader`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 1 - Identity, catalog and discovery

Catalog row: `spreader`, T1, tractor mount, 75 hp required, 12.2 m, sole capability
`fertilize`, 2,400,000c new / 1,260,000c used / 54,000c/month lease, 7-day lead
(source-verified: `src/farmbench/catalog/data/equipment.json:636-660`).
`fertilize` is a published operation (`src/farmbench/catalog/equipment.ts:8-30`), the
parser de-duplicates ids (`:191-224`) and `get_machinery_status` publishes every catalog
machine including tier, lead and the three prices (`src/farmbench/tools/registry/machinery.ts:667-684`).

| Claim | Evidence | Class |
|---|---|---|
| Literals: T1, 75 hp, 12.2 m, fertilize, 2,400,000/1,260,000/54,000, lead 7 | equipment.json:636-660 | source-verified |
| `fertilize` operation exists | catalog/equipment.ts:28 | source-verified |
| One entry (duplicate id rejected) | catalog/equipment.ts:198-204 | source-verified |
| Catalog prices exposed in status | registry/machinery.ts:667-684 | source-verified |

Stage result: **fully functional**.

## Stage 2 - Acquisition: cash, lease, lead, used condition

`buy_machine` charges the catalog price, applies `equipmentLeadTimeDays` (7 here) and
stamps `availableYearIndex/Day` when lead > 0
(`src/farmbench/tools/registry/machinery.ts:879-882, 961-974, 1142-1222`). An order whose
arrival passes day 365 is refused `LEAD_TIME_EXCEEDS_HORIZON` (`:961-974`). Used units mint
at condition 58 with 2,000 h and lead 0 (`:857-882, 1154-1156`; `src/farmbench/engine/machinery.ts:639`).
`lease_machine` prices month 1 through `leaseMachineCostCents`, applies the same lead and
schedules 11 more payments (`registry/machinery.ts:1688-1824`).

| Claim | Evidence | Class |
|---|---|---|
| 7-day lead enforced before usable | registry/machinery.ts:882,1181-1222 | source-verified |
| Lead-beyond-horizon refusal | registry/machinery.ts:961-974 | source-verified |
| Used mint 58 / 2000 h | registry/machinery.ts:1154-1156 | source-verified |
| Lease debit + scheduled months | registry/machinery.ts:1714-1824 | source-verified |
| Cash/asset balanced post | registry/machinery.ts:1235-1255; equipment-acquisition.ts:53-80 | source-verified |

Stage result: **fully functional**.

## Stage 3 - Factory option and compatibility

`lime_spreader_kit` is a real factory option: 400 kg, 60,000c, `requiresCapability:
'fertilize'` (`src/farmbench/engine/machinery.ts:1141-1147`). A kit on a machine without
`fertilize` is refused (`machinery-configure.ts:311-343`), and a spreader without the kit
is refused for lime (`src/farmbench/tools/registry-work-order-lime.ts:158-165`).
`checkMachineConfigure` admits a 75 hp tractor and charges 0.5 h / 8 kph on a live order
(`machinery.ts:761,766,942-957`; `machinery-configure.ts:598-653`).

| Claim | Evidence | Class |
|---|---|---|
| Kit 400 kg / 60,000c / fertilize-only | machinery.ts:1141-1147 | source-verified |
| Kit-less spreader refused `LIME_SPREADER_REQUIRED` | registry-work-order-lime.ts:158-165 | source-verified |
| Capability mismatch refused | machinery-configure.ts:325-343 | source-verified |
| Attach 0.5 h / 8 kph | machinery.ts:761,766,942-957 | source-verified |

**Gap (LS-01).** The kit's 400 kg is stamped as machine weight
(`machinery-configure.ts:369-374`); it is not a per-pass lime tonnage cap (see stage 6).
Stage result: **mostly functional**.

## Stage 4 - Best/worst field conditions

Weather multipliers are x2.5 mud, x1.6 frozen, x1.5 forced (`src/farmbench/engine/machinery.ts:173-216`).
Grounding is condition < 40 (`:636,705-707`); `machineWorkRateFactor` is 1 at >= 70,
0.8-0.9 at 40-69, 0 below (`:374-381`). Cold-season wear factor is
`COLD_WEAR_MULTIPLIER` (4) against 0.5 in season (`src/farmbench/engine/machinery-system.ts:449-451`).

| Claim | Evidence | Class |
|---|---|---|
| Mud/frost/forced multipliers | machinery.ts:204-215 | source-verified |
| Grounded / work-rate reads | machinery.ts:374-381,705-707 | source-verified |
| Cold-season factor | machinery-system.ts:449-451 | source-verified |

**Gap (LS-03)** repeats the cold-wear drift (8x warm, not 2x). pH and the lime
recommendation are read by `buildObservation` via `phQualityFactor`
(`src/farmbench/engine/soil.ts:737-744`; `src/farmbench/engine/nutrient-demand.ts:760`).
Stage result: **mostly functional**.
