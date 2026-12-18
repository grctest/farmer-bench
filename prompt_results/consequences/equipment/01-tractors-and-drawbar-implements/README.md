# Consequence audit - tractors and drawbar implements

Source-first audit of neglected, delayed, misconfigured, contaminated, broken or
unsafely operated utility/row-crop tractors and their drawbar tillage implements.
Prior reports in this folder are historical leads only; every claim below was
re-checked against current source.

## Scope

| Asset id | Catalog facts (`src/farmbench/catalog/data/equipment.json`) |
|---|---|
| `utility_tractor_75` | tractor, T1, 75 hp, 30 kph, 7 L/h, 70 L tank, `transport_machine`; 2,800,000c new / 1,470,000c used / 63,000c per month lease; lead 0 |
| `row_crop_tractor_150` | tractor, T2, 150 hp, 30 kph, 14 L/h, 250 L tank, `transport_machine`; 7,000,000c / 3,675,000c / 157,500c; lead 7 |
| `row_crop_tractor_300` | tractor, T3, 300 hp, 30 kph, 26 L/h, 500 L tank, `transport_machine`; 16,000,000c / 8,400,000c / 360,000c; lead 21 |
| `chisel_plow_12ft` | tillage, T1, requires 150 hp, 3.7 m, `till`; 1,400,000c / 735,000c / 31,500c; lead 0 |
| `field_cultivator_15ft` | tillage, T1, requires 150 hp, 4.6 m, `till`; 1,200,000c / 630,000c / 27,000c; lead 0 |
| `subsoiler` | tillage, T1, requires 150 hp, 3.0 m, 5 kph, `till`; 900,000c / 472,500c / 20,250c; lead 7 |

Opening fleet (`equipment.json#starting_fleet`, stamped by
`src/farmbench/engine/scenario.ts#buildStartingState`): `utility_tractor_75`
condition 65 / 3,200 h, `row_crop_tractor_150` condition 55 / 5,800 h,
`chisel_plow_12ft` condition 60, `field_cultivator_15ft` condition 60.
`row_crop_tractor_300` and `subsoiler` are not owned at opening and must be
bought (or leased) and delivered. Opening `machineId` equals `equipmentId` for
these catalog rows; purchased units get a generated `machineId` from
`src/farmbench/core/ids.ts#nextMachineId` while `equipmentId` stays the catalog id.

Opening yard (`scenario.ts#STRUCTURES`, `#OPENING_DIESEL_LOT`): `machine_shed`
3,000 sq ft condition 70 (15 implement slots at
`infrastructure-assets.ts#SHED_SQ_FT_PER_IMPLEMENT` = 200), `fuel_tank` 2,000 L
condition 80, diesel lot `L-001` 1,000 L / 120,000c, summer grade, clean.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2` and `3` specified, **not executed** (no probe authorized) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening |
| Observability | `full` |
| Livestock detail | `herd` (declared audit identity; not material to these six assets) |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730-day reasoning for year-boundary claims |

## Evidence classes

- **source-verified** - read in current `src/farmbench/**` or `lat.md/**`.
- **committed-artifact** - catalog JSON, README/CHANGELOG text.
- **runtime-probed** - none. No probe was authorized and none was run.
- **historical** - prior `prompt_results/` reports, used only as leads.

## Overall verdict

**Partially functional.**

### Technical support

Strong for the core tractor/implement chain: the shared
`machineCapabilityVerdict` gates power, capability, attachment, delivery,
laid-up, grounded, service and fuel before binding; wear, breakdown, structural
implement break, fire, cold exposure, service, calibration and repair all
mutate persisted machine state and post once-keyed ledger entries; both halves
of a tractor/implement pair can pause the same order. The chain is incomplete
in named seams: the machine **spill** failure class has no trigger (no caller
of `recordMachineSpill`/`containMachineSpill`), **implement fouling** helpers
are consumed by no settlement path, the machine **fuel-contamination** stamp
has no live writer and refuel's burn outlet bypasses the shared fuel-lot gate,
and the scheduler's auto-dispatch does not claim a shared **attachment**.

### Economic result

Negative by design, and that is the intended anti-minting result: the used-sale
haircut (25%), hours/age depreciation and repair prices derived from the
current resale basis mean ownership cannot create NAV. A new 300 hp tractor
sold immediately loses at least 25% of 16,000,000c before commission and
transport. Two economic defects keep the result from being clean: fueled-machine
fuel is expensed twice (refuel and work-order burn both debit an expense account
and credit inventory), and lay-up cover spans two winters for one 8,500c charge.

## Highest-severity findings

1. **High** - machine spill seam has no trigger; `MACHINE_SPILL` can never fire
   in live play (`machinery.ts#recordMachineSpill` / `#containMachineSpill` have
   no production callers).
2. **High** - double fuel expense and double diesel-inventory credit for fueled
   machines (`scheduler/index.ts#postWorkOrderCosts` after
   `machinery-logistics.ts#refuelToolEntry`).
3. **Medium** - lay-up protection leaks into the next crop year while the
   capacity gate is year-scoped (prior finding, still open).
4. **Medium** - explicit lay-up branch is dead because `applyMachineLayUp`
   hardcodes `automatic = true` (prior finding, still open).
5. **Medium** - `clean_implement` charges 2,500c but no settlement reads
   `implementFoulingPct`, `foulingFuelUpliftPct` or `foulingWearUpliftPct`.
6. **Medium** - contaminated diesel can be burned through `refuel`; the shared
   fuel-lot exit gate is wired for sale, collateral and insurance only.

## Coverage caveats

Runtime behaviour was not re-probed. Every positive/negative scenario in this
folder is a source-derived expectation, not an executed outcome. Seed repeats
(2, 3), the 730-day horizon and `realism_v1` seam runs are specified by the
audit contract but were not executed. No tests, lint, typecheck, `lat check`,
full check chain or live provider was run.
