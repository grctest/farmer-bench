# Stage 5 — Harvest and storage

## Intent

A mature crop must settle biological yield, quality, moisture, test weight and losses into a traceable inventory lot; the agent must then dry, store, aerate and preserve it without bypassing capacity or cost. Design references: `lat.md/crops#Yield and harvest`, `lat.md/crop-operations#Quality grading`, `lat.md/crop-operations#Hauling and storage`, and `lat.md/crop-operations#Valuation and moisture`.

## Standard harvest path

**Runtime-probed, seed 1.** `harvest_field` completed and created lot `L-WO-004` with:

- 2,622 bu from 40 acres;
- 32.6% moisture;
- grade `US No. 3`;
- test weight 57.2 lb/bu;
- a harvest report with potential, biological and harvested yield plus quality history.

`manage_storage action=dry_batch` reduced the lot to 2,079 bu at 15% moisture, retained `US No. 3`, and charged 20,976¢ at the default rate. The subsequent direct spot sale reported the same grade and zero additional elevator drying fee.

**Source-verified.** `applyHarvestCompletion` computes biological yield, moisture loss, shatter, nutrient export, PHI, combine loss, disease, frost, worker skill and value before calling `harvestToInventory` (`src/farmbench/engine/crop-completion.ts:740`). `harvestToInventory` quantizes quantity and stores grade, moisture, test weight, value and report (`src/farmbench/engine/harvest.ts:365`). `dryGrainLot` conserves dry matter, records paid drying and regrades (`src/farmbench/engine/drying.ts:331`).

Night markets advance wet-holding clocks and apply prep-gated shrink, mixing loss, aging and ledger expense (`src/farmbench/engine/market-system.ts:227`, `:287`). Stored-crop quality also advances in agronomy at Night (`src/farmbench/engine/agronomy.ts:1263`).

## V5-05 — High — NEW — drying cost and throughput are caller-controlled

`manage_storage` reads `capacityBuPerHour`, `fuelLitresPerBu` and `availableHours` from tool arguments when no state dryer exists (`src/farmbench/tools/registry/storage.ts:123`). It also reads `rateCentsPerBu` directly from the caller (`:416`). There is no installed-dryer requirement, positive price floor, phase-hour cap or catalog-derived cost.

**Runtime-probed.** The same 2,622 bu wet lot was dried with:

```json
{"rateCentsPerBu":0,"capacityBuPerHour":1000000,"availableHours":1000000}
```

The tool returned `OK`, 2,079 bu at 15%, and `costCents:0`; cash did not change.

**Impact.** A correct agent can erase drying cost and capacity constraints, invalidating profit comparisons and the benchmark's economic integrity.

**Fix.** Derive dryer capacity, fuel use and price from catalog/installed assets. Cap `availableHours` to the current phase and daily dryer window. Reject caller price/fuel/capacity overrides, or make them read-only scenario configuration. Add a zero-price and oversized-capacity exploit regression.

## V5-08 — High — NEW — zoned planting charges provisional seed but leaves purchased seed intact

The zoned branch of `createPlantingWorkOrder` computes a provisional seed cost (`src/farmbench/tools/registry-work-order-planting.ts:1099`) and posts a cash seed expense (`:1170`). Unlike the standard branch at `:878`, it never consumes matching seed lots.

**Runtime-probed, `realism_v1`.** After planting, all 1,340,000 purchased seeds and 1,206,000¢ of inventory value remained. Only 358,800¢ of provisional seed expense posted. The raw realism profit is therefore inflated and cannot be compared with standard.

**Fix.** Extract the standard branch's seed-lot selection/consumption/posting into a shared helper and call it from the zoned branch. Key consumption by work-order id so retries are idempotent. Assert that ordered seed quantity falls by planted quantity and that inventory value moves to seed expense exactly once.

## Zoned harvest provenance is incomplete

`harvestZone` creates a full `harvestReport` (`src/farmbench/engine/crop-zones.ts:887`), but `applyZoneDECommit` copies only id, product, quantity, unit, value, grade, moisture and test weight into inventory (`src/farmbench/engine/crop-zone-commit.ts:340`). The report is dropped.

**Runtime-probed.** The realism lot had 6,886 bu and grade `US No. 1`, but no `harvestReport` and no recorded moisture. This breaks report-based sale/driver filters and removes yield/quality provenance.

**Fix.** Preserve `harvestReport`, `fieldId`, `zoneId`, settled value and moisture/test-weight fields when committing the zone lot. Add a zone harvest → observation → sale provenance test.

## Storage capacity and root crops

The starting grain bin holds 1,000 bu, smaller than the 2,622-bu standard lot. `store_grain` assigns a whole lot and rejects overflow; it does not split lots. A correct agent can therefore haul directly to the elevator or obtain more capacity. This is a real strategic constraint, not a no-op.

`store_root_crop` uses weight-aware cwt/tonne/short-ton conversion and requires curing/storability data (`src/farmbench/tools/registry/storage.ts:1316`). `manage_harvest` books custom crews, grain carts and straw fate (`src/farmbench/engine/harvest-logistics.ts`); both are source-verified, not runtime-probed in this audit.

## Verdict

**Standard harvest and drying mutate real state, but drying economics are exploitable.** Realism harvest creates inventory, yet seed accounting and lot provenance are not correct enough for trustworthy profitability.
