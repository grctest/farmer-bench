# Stage 7 — Profit and repeatability

Audit run header: seed=1 (`--seed 1`) | ruleset=realism_v1 (standard) |
opening=standard `buildStartingState` (F-001, 40 ac, $100,000 cash) |
horizon=365 days (Y0 D1..D365) | runtime=not re-probed.

## Scope

Reconcile seed, mow/rake/bale, storage, tests, spoilage, feed use and sale
proceeds; repeat a cutting cycle and test rain damage, blocked baling, depleted
lots and year-boundary storage. Separate technical support from economic
viability.

## Technical support

| Area | Finding | Evidence class |
|---|---|---|
| Repeated cut cycle | The annual guard is `field.lastForageCutYearIndex === clock.yearIndex` plus active-windrow checks in `forageCutBlockReason`; on the next crop-year the guard clears, and a baled windrow is pruned at the next `beginForageCut`. A planted alfalfa stand persists (the forage cut does not remove `cropStand`), so a second annual cut is reachable in source. | source-verified |
| Rain damage | `cureWindrowDay` adds +9 % moisture and a rain hit (precip > 1 mm), −6 quality on rain, −1 while > 30 % moisture; `foragePriceFactor` multiplies by 0.85 when rained on and by `max(0.75, 1 − 0.015×daysDelayed)` after day 0; baling salvage (rainHits ≥ 2 or quality ≤ 60) halves value and takes a 0.7 yield factor. | source-verified |
| Blocked baling | `baleForage` returns `STORAGE_FULL` with `availableKg` and optional `nextStorage`; `applyForageWorkOrderCompletion` emits `FORAGE_BALE_BLOCKED`; the scheduler requeues the order (`queued`, machine/operator cleared) and reverses work-order costs; the windrow is retained. Re-activation is required. | source-verified |
| Depleted lots | `sellSpotLot` syncs the seam record to the remaining inventory quantity and sets `depleted` at zero; `sell_forage` refuses with `INVENTORY_SHORT`; `testForageLot` refuses depleted/zero lots; `advanceForageNight` prunes depleted records. | source-verified |
| Year-boundary storage | Spoilage and combustion run every Night on the persisted lot (including across the year boundary); `harvestedYearIndex/Day` persist and the aging alert uses the absolute ordinal. | source-verified |
| Year-boundary read | **F-01** — `manage_forage action=status` throws `HARNESS_ERROR` on days 360–365 because the 7-day forecast does not wrap the day. This is the one year-boundary failure found. | source-verified |
| Duplicate/placeholder guards | `TOOL_BY_NAME` rejects any duplicate `manage_forage`/`sell_forage` registration at module load; one entry each; no placeholder. `manage_forage` re-checks `isForageCropId` and `isForageStorageId` on every path. | source-verified |
| Fixed seed determinism | Weather (`dailyWeather`), curing (`cureWindrowDay`), spoilage (`forage.spoilage`), combustion (`forage.combustion`) and lab RFV (`forage`) are all keyed by the run seed; no `Math.random` or clock wall-time is used on the forage path. | source-verified |

## Economic reconciliation (source-derived arithmetic; NOT a runtime result)

Assumptions: standard opening field F-001 = 40 acres = 16.19 ha; no livestock;
leased `forage_cutter` (27,000 c/month) + `baler_hay_equipment` (78,750 c/month)
for ~3 months; bale made the same day as the cut (day-0 early premium 1.08);
alfalfa base quality 92, safe moisture ≤ 18 %; seed-alfalfa 520 c/lb at 17.5
lb/ac.

| Item | Full-maturity stand | Late-summer (partial GDD) stand |
|---|---|---|
| Seed cost | 700 lb × 520 c = 364,000 c ($3,640) | same |
| Gross biomass | 16.19 ha × 6,000 kg/ha = 97,128 kg | maturity fraction ≈0.55 × plantingFitness (0.5–1.0) → ≈27,000–53,000 kg |
| Settled bale quantity | ×0.85 ×0.92 = 75,950 kg | ≈21,000–41,800 kg |
| Value per kg | `18×0.92×1.08 ≈ 18 c/kg` | same (quality may be lower if rain) |
| Gross revenue | ≈1,367,000 c ($13,670) | ≈375,000–750,000 c ($3,750–$7,500) |
| Storage | barn 0 c/kg; bunker needed at full maturity (80,000 kg cap) 1 c/kg ≈ $760 | barn 0 c/kg |
| Lab test | 4,500 c ($45) optional | same |
| Equipment lease (≈3 months) | ≈316,000 c ($3,160) | same |
| Seed + lease + test | ≈$6,850 | ≈$6,850 |

Reading (source-derived only):

- One **full-maturity** 40-acre cut is plausibly profitable against leasing
  (≈$13.7k revenue vs ≈$6.9k seed + lease + test before fuel/wear).
- In the **365-day horizon starting Jan 1** the catalog alfalfa window
  (Aug 10 – Sep 10) forces an autumn planting and only a partial-GDD cut
  (≈$3.8k–$7.5k revenue against ≈$6.9k seed + lease + test), i.e. year-0 is
  likely break-even or loss-making for fresh alfalfa on this seed; the
  full-maturity cut is a year-1 event.
- Buying the implements outright (1,200,000 + 3,500,000 = 4,700,000 c) costs
  more than the year-0 crop; leasing or used equipment is the economical path.
- No seed-1 profit number is claimed: no dispatcher probe was run.

## Accounting reconciliation (source-verified, symbolic)

- **Seed expense**: `order_input` (inventory/cash) at catalog price.
- **Mow/rake/bale**: scheduler work-order fuel + wear (`postWorkOrderCosts`,
  memo `<orderId> costs`, reversed on a blocked bale); baling posts a separate
  `storage` debit only for bag/bunker storage.
- **Test**: `crop_protection`/cash debit of `FORAGE_TEST_COST_CENTS` (4,500).
- **Spoilage/combustion**: `losses`/`inventory` debit/credit at lot book value.
- **Feed use**: hay/silage leaves inventory into the herd reserve; consumption
  charges the reserve value (no double charge).
- **Sale**: `cash` debit / `crop_sales` credit; inventory (state) declines;
  forage seam lot synchronized.
- **NAV**: `computeDetailedNav` counts `state.inventory` value once; the forage
  seam is not separately valued, so hay is not double-counted.

## Defects found in this stage

- **F-01 (Critical)** — year-boundary `manage_forage action=status` harness
  error (see stage 1).
- **F-02 (Medium)** — pasture mow default silently completes without a windrow
  (see stage 3), affecting repeatability on partial-pasture fields.
- **F-06 (Low)** — `coverDays` does not include emergency/pasture hay
  (see stage 5), so repeat-season budget reads can be inconsistent.

## Stage verdict

**Partially functional (source-verified).** Technical support is complete for a
single season of cuts except the year-boundary status crash and the pasture
default; a second annual cycle is source-reachable. Economic viability is
**unverified** and, on source-derived arithmetic, seed-1 year-0 alfalfa is
likely marginal because the catalog planting window pushes a new stand into a
partial-GDD autumn cut.
