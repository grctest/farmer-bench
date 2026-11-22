# Stage 1 — Orientation: can the agent see quality before sale?

## Intended behavior (lat.md)

`lat.md/livestock.md#Dairy and processing` says dairy adds "milking, cooling, grade, and dry-off", with components derived/priced by `deriveMilkComponents`/`milkComponentPricing` and SCC discounted by `milkSccDiscountFactor`, tank temperature tracked by `dairyTankTick` and `tankDumpNotice` flagging a failed cold chain. `lat.md/tools.md#Observations` requires `buildObservation` to project herd truth "without leaking internal or operator-only state", and `lat.md/tool-catalog.md#Observation and memory` lists `milk_test`-class reads. `lat.md/tool-domains.md#Schema fallbacks` promises that generated schemas expose the handler argument surface for high-traffic agent tools. The persona must see lactation state, components, SCC and tank temperature **before** deciding to collect or sell.

## What works now

- `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:142-220`) publishes, for a dairy herd, `lactationDay`, `scc`, `tankTempC`, `mastitis`, `missedMilkings`, `milkingsPerDay`, `breeding`/`gestationDays`/`calvingDate`. After one Night tick a seed-1 dairy herd reported `scc:80`, `tankTempC:3`, `lactationDay:1`, `missedMilkings:3`.
- `milk_test` (`src/farmbench/tools/registry/observability.ts:900-1000`) is registered, phase `*`, returns `bulkScc` from the live herd (`herd.scc`) and, in realism detail, a paginated per-cow table with `scc` and `blockReason` from `dairyPerCow` (`src/farmbench/engine/livestock-cohorts.ts:957-1026`).
- The alerts in `buildObservation` (`src/farmbench/engine/observe.ts:1786-1855`) emit dry-off, calving, attrition-risk and tank notices.
- Tool discovery is complete: `listTools()` (`src/farmbench/tools/registry.ts:449`) returns 401 tools including `milk_test`, `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `sell_product` and `process_value_added_batch`.

## What is broken or missing now

**M3 — Component levels can never be observed before sale.** `herd.milkFatPct` and `herd.milkProteinPct` are declared optional on `HerdState` (`src/farmbench/engine/state/herd-state.ts:134-136`) but are **never written anywhere in the engine or tools**. Every reader falls back to `null`: `get_herd_status` (`foundation.ts:195-196`), `get_livestock_status` (`observability.ts:980-981`) and `milk_test` (`observability.ts:978-979`). The only place real derived values appear is the **result payload of `manage_livestock collect`** (`registry-livestock.ts:849-863`) and `sell_product` (`registry-livestock-sales.ts:711-720`) — i.e., after the agent has already committed the load. Probe: `milk_test` on a live dairy herd returned `{"bulkScc":80,"milkFatPct":null,"milkProteinPct":null}`. The advertised "Lab milk quality ... fat, protein" is therefore false at the herd level.

**M4 — The per-cow read misreports yield and ignores the real tank.** `dairyPerCow` hardcodes `peakYieldKg: 27` (`livestock-cohorts.ts:987`) while the calibrated peak is ~41.4 kg (`calibrated-livestock.ts:238-244`), and defaults `tankTempC = 3` (`livestock-cohorts.ts:974`) even though `milk_test` never passes `herd.tankTempC`. Per-cow dumped/saleable pounds are therefore computed at the wrong yield and with a permanently cold tank; `PerCowMilk` has no fat/protein fields at all.

**M8 — Opening orientation has no dairy herd.** Seed 1 starts with one 60-head layer herd and no parlor. The agent must discover `buy_livestock` and `buy_machine` (a used parlor, `used:true`, delivers immediately; a financed new one has a 28-day lead time) before any quality loop exists. Nothing in `buildObservation` names those enabling tools for a would-be dairy specialist; the generic opportunities list ranks by active domain only.

**Cited design gap.** `lat.md/tool-domains.md#Schema fallbacks` claims common argument keys are merged into every generated schema, but the dairy-specific handler keys (`product`, `unit`, `inventoryLotId`, `kind`) are still only discoverable by reading handler source or probing; no schema description names them.

## Exact fixes

1. Persist derived components on the herd at each Night dairy pass: in `src/farmbench/engine/livestock-tick.ts` near the lactation update (`:408-445`), call `deriveMilkComponents({ daysInMilk: lactationDay, scc, mastitisCases: mastitis })` and write `milkFatPct`/`milkProteinPct` onto the updated herd, so `get_herd_status`, `milk_test` and `get_livestock_status` show them before collection.
2. In `milk_test` (`observability.ts:900-1000`), pass `tankTempC: herd.tankTempC ?? 3` and real per-cow peak yield into `dairyPerCow`; replace the hardcoded 27 kg at `livestock-cohorts.ts:987` with `calibratedPeakYieldKg()`.
3. Add an orientation alert in `buildObservation` when a dairy-quality strategy has no dairy herd or no delivered parlor, naming `buy_livestock` and `buy_machine` as `requires`.
4. Advertise `product`/`unit`/`inventoryLotId` and `kind` in the generated schemas/descriptions for `manage_livestock`, `sell_product` and the health tools.
