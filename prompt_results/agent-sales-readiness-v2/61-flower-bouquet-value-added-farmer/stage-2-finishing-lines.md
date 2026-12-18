# Stage 2 - Finishing lines

**Question:** are `PROCESSING_LINES` the real published yields, costs, prices and shelf-life bands in use, and is there a bouquet/wreath line or is that wiring missing?

**Status: the lines exist and are live. Flower-specific product/provenance wiring is missing.**

## Probe

```sh
bun probes/flower-probe.ts     # SEED=1
```

Seed `1`, `createRun({seed:'1'})`, then the real dispatcher:

- `build_processing_line {kind:'bouquet'}` -> `OK`, `{id: "VAL-bouquet-0-1-1", costCents: 1800000}`; cash falls by 1,800,000 and a NAV-bearing structure with the same id is appended.
- `process_value_added_batch {lineId, lotId}` on a 200-bunch `cut_flowers` lot -> `OK`, `{processedKg: 72.5748, outputKg: 66.768, costCents: 76929, outputValueCents: 206929, remainingCapacityKg: 87.4252}`.

The observed numbers are exactly `PROCESSING_LINES.bouquet` in use: `capacityKgPerDay 160`, `yieldRatio 0.92` (66.768 / 72.5748 = 0.92), `labourMinutesPerKg 40` + `energyCentsPerKg 60` = 76,929c for 72.5748 kg.

## Published flower lines (`src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `:157-195`)

| kind | yield | capacity kg/day | labour min/kg | energy c/kg | shelf life | register c/kg |
|---|---|---|---|---|---|---|
| bouquet | 0.92 | 160 | 40 | 60 | 10 | 4,200 |
| wreath | 0.85 | 120 | 55 | 40 | 14 | 3,600 |
| dried_flowers | 0.35 | 200 | 18 | 320 | 365 | 5,800 |

Grain/dairy analogues in the same table: cheese 60, butter 45, canning 365, freezing 180, curing 90 (days).

## Source symbols inspected

| Symbol | Live caller chain |
|---|---|
| `PROCESSING_LINES` (`:56`) | `buildProcessingLine` (`:739`) <- `build_processing_line` tool; `processValueAddedBatch` (`:887`) <- `process_value_added_batch` tool; `finishedGoodPriceCentsPerKg` (`:206`) <- `sellFinishedGoodLot` (`tools/registry/markets.ts:169`); `valueAddedObservation` (`observe-alerts.ts:2304`) |
| `isProcessingLineId` (`:548`) | `build_processing_line` handler (`tools/registry/value-added-processing.ts:98`), `finishedGoodPriceCentsPerKg` (`:211`), `assertValueAddedState` (`invariants-extra.ts:974`) |
| `processValueAddedBatch` (`:887`) | `process_value_added_batch` tool -> dispatcher |
| `buildProcessingLine` (`:739`) | `build_processing_line` tool -> dispatcher |
| `MAX_PROCESSING_LINES` (`:288`) / `MAX_PROCESSING_BATCHES` (`:291`) | `buildProcessingLine`, `processValueAddedBatch`, `assertValueAddedState` |

## What works

- The bouquet/wreath/dried lines are real, ownable, capacity-bounded and NAV-bearing; one line per kind is enforced (`ALREADY_INSTALLED`) before cash moves.
- Yield ratio, labour, energy and shelf life all come from the same profile object the sale and observation read - one table, no fork.
- Per-day capacity is persisted (`processedDayKey` / `processedTodayKgByLine`) and enforced (`CAPACITY_EXCEEDED`), and a partial raw lot keeps its remainder.
- Flower bunch inputs convert through the canonical net-weight contract (`rawLotQuantityKg` -> `flowerBunchesToPounds`), so a bunch is never read as a bushel.

## What is broken / missing

1. **No catalog product record for any finished flower good.** `src/farmbench/catalog/data/products/` has no `processed_bouquet` / `processed_wreath` / `processed_dried_flowers` row, so `marketPriceUnit('processed_bouquet')` returns the generic bushel default (`markets.ts:301`, `:320-332`) and product discovery/quoting has nothing to bind. Nearest verified owner: `src/farmbench/catalog/products.ts#ProductCatalogSchema` over `catalog/data/products/*.json` (see `lat.md/catalog-domains.md#Products, markets, and finance`).
2. **The flower register prices are unregistered engine literals.** `salePriceCentsPerKg` is not in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER`, has no `SOURCE_REGISTER` row and no `CALIBRATION_BANDS` entry, despite the code comment calling them "provisional estimate/low bands". Every other low-confidence price in this codebase is required to carry that tag.
3. **Two of the three flower lines are structurally loss-making at their published numbers.** Per kg of `cut_flowers` input (650 c/bunch, 0.8 lb/bunch = 1,791 c/kg):
   - bouquet: cost 1,791 + 1,000 labour + 60 energy = 2,851; revenue 0.92 x 4,200 = 3,864 -> **+1,013**
   - wreath: cost 1,791 + 1,375 + 40 = 3,206; revenue 0.85 x 3,600 = 3,060 -> **-146**
   - dried: cost 1,791 + 450 + 320 = 2,561; revenue 0.35 x 5,800 = 2,030 -> **-531**

   The module comment says each price is calibrated to recover raw input plus labour/energy with a modest margin; that is false for wreath and dried flowers (packaging excluded, best-case florist_a input).
4. **The line cannot be retired through the tool surface.** `sell_structure` refuses a structure backing a processing line with `enablingTool: 'decommission_processing_line'` (`tools/registry/structures.ts:82`), but no such tool is registered, and `decommissionProcessingLine` (`value-added-processing.ts:836`) has zero callers. The same is true of `decommission_postharvest_line` (`structures.ts:90`, `postharvest.ts:464`).
5. **`buildProcessingLine` allocates its id from `lines.length + 1`** (`:758`) instead of a high-water mark; a decommission followed by a same-day rebuild of the same kind would mint a duplicate structure id (latent while (4) has no tool).
6. **A cull flower source is silently disposed by the process tool** - `process_value_added_batch` routes it to `disposeRefusedLotForProcessing` before validating the line id (`tools/registry/value-added-processing.ts:39-82`, `:121`) and returns `OK` with `disposal: true`. The probe for a cull lot returned `{disposedBunches: 200, costCents: 5000, disposal: true}` and never created a bouquet.

## Fix

- Add `processed_bouquet` / `processed_wreath` / `processed_dried_flowers` product rows with a `kg` unit, a price index and provisional provenance; add the register prices to `PROVISIONAL_REGISTER` + `SOURCE_REGISTER` and a `CALIBRATION_BANDS` row.
- Re-price `wreath` (3,600 -> at least ~3,760 c/kg) and `dried_flowers` (5,800 -> at least ~7,320 c/kg) or label them explicitly as loss-leaders; the current comment is wrong.
- Register `decommission_processing_line` (and `decommission_postharvest_line`) as tools, or drop the phantom hint and let the structure be sold once the line is stopped.
- Allocate processing-line ids from a persisted high-water mark.
- Make the cull-input branch validate the line first and return a distinct `REFUSED_LOT_DISPOSED` result instead of a bare `OK`.
