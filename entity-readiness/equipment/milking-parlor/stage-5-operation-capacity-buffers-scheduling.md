# Stage 5 — Operation, capacity, buffers and scheduling

**Stage verdict: Not functional for the advertised parlor throughput.** Milk yield is real and persisted (nightly `dailyMilkKg` → herd product units → collect lot → sale), and `dairyTankTick` is live at Night. But a milking consumes zero operator-hours and zero cow-time, 40+ cow herds pay no published time, and no bulk-tank buffer blocks a full tank.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Work order consumes hours | No milking work order exists; `collectLivestock` reads no `hours`/`worker` | `src/farmbench/tools/livestock/registry-livestock.ts:664-1002` | source-verified (defect MP-01) |
| 2–3 h/day per 40 cows | No constant or computation for milking time anywhere in `src/` | global search: no milking-hours symbol | source-verified (defect MP-01) |
| 6 stalls bound concurrency | No stall field; collect draws the whole daily pool in one call | `registry-livestock.ts:244-271,744-752`; `catalog/data/equipment.json:828` | source-verified (defect MP-08) |
| Bulk tank full gate | `storageCapacityAvailable` is a bin-capacity helper; no caller in dairy collect/sale | `src/farmbench/engine/storage-logistics.ts:229-234`; no collect caller | source-verified (defect MP-10) |
| Per-cow yield persisted | `dailyMilkKg` feeds `productUnitsPerHead` at Night; `milkLbDay` is written only for realism individuals | `src/farmbench/engine/livestock-tick.ts:1032-1049`; `src/farmbench/engine/livestock-tick-helpers.ts:513-539`; `src/farmbench/engine/livestock-cohorts.ts:306-322,999-1023` | source-verified (defect MP-04) |
| Tank tick receives milk | `dairyTankTick` runs in the livestock Night system with persisted `tankTempC`, weather and cooler capacity; it does not receive a collect quantity | `src/farmbench/engine/livestock-tick.ts:990-1005` | source-verified |
| Collect changes only a counter? | No: it decrements product units, stamps milk dates, mints an inventory lot and posts a ledger entry — but touches no cow yield/tank state directly | `registry-livestock.ts:916-968` | source-verified |
| SaleBlocked state | Computed per call by `milkAndBlock`/`saleGateForHerd`; not persisted on an individual cow | `src/farmbench/engine/dairy-operations.ts:392-446`; `src/farmbench/engine/state/realism-contracts.ts:121` | source-verified (defect MP-04) |

## Full trace

- **Public tool / action + exact schema.** `manage_livestock action=collect product=milk` (`livestock`, `manage`, `M/A/E`) with `animalIds`/`unit`; no `hours`, `stallCount` or `machineId` argument exists in the generated schema (`src/farmbench/tools/input-schema-fallbacks.json`). Reads: `get_machinery_status`, `get_herd_status`, `get_observation`.
- **Registration / availability predicate.** One `manage_livestock` entry with herd predicate (`src/farmbench/tools/livestock/livestock.ts:8-22`); machinery tool group assembled once (`src/farmbench/tools/registry.ts:380-441`).
- **Handler.** `collectLivestock` draws `stockUnits` from `herd.productUnits`/`productUnitsByProductId` via `resolveProductUnitDraw` (`registry-livestock.ts:244-271,744-752`), applies gates, and writes a lot plus ledger entry (`916-968`). No labour, machine or tank write occurs.
- **Engine mutation.** Nightly `productUnitsPerHead` computes `(dailyMilkKg × 2.20462 × missed/mastitis/feed/dump/quality factors) / 4` (`livestock-tick-helpers.ts:513-539`) with the parlor-independent `peakYieldKg` and `milkingsPerDay` (`livestock-tick.ts:1032-1049`). `dairyTankTick` updates the persisted tank temperature/dump share in the same Night pass (`livestock-tick.ts:995-1005`).
- **Scheduler / Night caller.** There is no scheduler caller for milking. The machinery Night pass only sees progressed field work orders (`machinery-system.ts:159-166`); the dairy Night pass produces milk units (`livestock-tick.ts`).
- **Persisted state + invariants.** Herd `productUnits`, `tankTempC`, `lastMilkDay`, `milkingsPerDay`, `scc`, `mastitis` persist (`herd-state.ts:165-192`); integer lot quantities and safe-integer money are invariant-checked (`src/farmbench/engine/state/invariants.ts:896-904`).
- **Observation / alert.** `buildObservation` publishes `dairyTanks` with temperature and `herds` with milk readiness (`observe.ts:191-201,322-337`); a warm/full tank is disclosed by `tankDumpNotice` at Night (`dairy-operations.ts:306-325`).
- **Ledger / NAV settlement.** Collect books inventory debit / livestock_sales credit at catalog value (`registry-livestock.ts:917-929`); sale re-prices with component/SCC/welfare/grade factors and posts cash (`registry-livestock-sales.ts:748-795`). No operator cost or parlor wear cost is booked, so cash margin is overstated relative to the published 2–3 h/day.
- **Exact symbols / evidence class.** All **source-verified**; no runtime proof of a 40-cow collect or a full-tank call.
