# Stage 2: Harvest moisture

## Scope

Trace `drydownMoisture` from field conditions into the lot and check whether the agent can observe it.

## Docs consulted

- `lat.md/crops.md#Harvest grading and settlement` — documents `drydownMoisture`, `harvestGrade`, `moistureDiscountCents` and `harvestToInventory`.
- `lat.md/crop-operations.md#Valuation and moisture` — the calibrated weather-moisture path.
- `lat.md/enterprise-economics.md#Chains and sale paths` — the settlement reader for lot quality.

## What works (`source-verified`)

- Harvest moisture is computed by `estimateHarvestMoisture` ([crop-completion.ts:603](/workspace/farmer-bench/src/farmbench/engine/crop-completion.ts:603)) from the stand's maturity ordinal, seeded weather, relative humidity and the calibrated drydown rate, plus the excess-nitrogen moisture uplift.
- That value is written to the harvested lot as `moisturePct` ([crop-completion-harvest.ts:832](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:832) and `#1526`), and the zoned harvest path uses the same helper ([crop-zone-commit.ts:424](/workspace/farmer-bench/src/farmbench/engine/crop-zone-commit.ts:424)).
- The grade is formed from the same moisture through `harvestGradeForCrop` → `harvestGrade` ([crop-completion-harvest.ts:1541](/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts:1541), [harvest.ts:280](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:280)). For a 20% corn lot `harvestGrade` returns `"high moisture"` (`runtime-probed` helper).
- The field observation exposes the same estimate in `explain.qualitySplit.moisturePct`, `explain.harvestHaircut.moisturePct` and the `drydown` series ([observe-views.ts:4321-4720](/workspace/farmer-bench/src/farmbench/engine/observe-views.ts:4321)). A synthetic seed-1 corn stand at day 290 produced `24%` from `estimateHarvestMoisture`, matching the weather model rather than a flat default.
- `readGrainLotQuality` exposes the stored moisture to sale observation rows ([harvest.ts:1004](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:1004)).

## What is broken or missing

1. **`drydownMoisture` has no live harvest caller.** `rg` over `src/` finds one call site: `moistureSettlementPreview` in [harvest.ts:1039-1056](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:1039). The live harvest path uses `estimateHarvestMoisture` and its calibrated weather model; `harvest.ts#drydownMoisture` never determines a lot's moisture. This is a published-helper mismatch and contradicts the wording in `lat.md/crops.md#Harvest grading and settlement`.
2. **`projectedMoisturePct` on a saleable lot is always the current moisture.** The only caller of `moistureSettlementPreview` passes no `drydownDays` (default 0), so `drydownMoisture(moisturePct, 0) === moisturePct`. Probe: an observation row at 20% reported `projectedMoisturePct: 20`. The row gives the agent no field-drydown forecast.
3. **Harvest book value ignores moisture.** `harvestToInventory` computes `valueCents` from `basePrice.amount_cents × settledValueFactor − dockage` with no moisture adjustment ([harvest.ts:828-960](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:828)). NAV sums `lot.valueCents` directly ([scoring.ts:852](/workspace/farmer-bench/src/farmbench/engine/scoring.ts:852)), so a wet lot carries its pre-dock book value until it is sold. Probe: a 20% corn lot booked at 460,000c moved NAV by **−112,158c** when settled for 347,663c.
4. **Moisture is observable on the field but not published for a harvested lot when the sales slice is full.** This is the same four-lot slice defect as [01-orientation.md](01-orientation.md); the grain lot is omitted from `sales.saleableLots`.

## Fixes

- Either route harvest moisture through `drydownMoisture` (and update the docs) or remove `drydownMoisture`/`moistureDiscountCents` from the published surface and point the docs at `estimateHarvestMoisture` as the live authority.
- Pass a real `drydownDays` parameter into the sale-row projection or delete `projectedMoisturePct`; do not publish a field that is mathematically guaranteed to equal the input.
- Mark the harvest lot at a moisture-adjusted basis (at least `min(book, wet quote)`) so NAV and the sale quote agree, or publish a `wetBookValueOverstatementCents` disclosure on the lot.
- Ensure the sales slice prioritizes harvested grain lots over inert inventory so the field-to-lot moisture read is actually visible.

## Evidence

- `source-verified`: `crop-completion.ts#estimateHarvestMoisture`, `crop-completion-harvest.ts#832`/`#1526`/`#1541`, `crop-zone-commit.ts#424`, `harvest.ts#drydownMoisture`/`#moistureSettlementPreview`/`#harvestToInventory`, `observe-views.ts#4321-4720`, `scoring.ts#852`.
- `runtime-probed`: seed 1 synthetic corn stand → `24%`; sale row at 20% → `projectedMoisturePct: 20`; NAV delta −112,158c.
