# Stage 8 · Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the quality value actually landing in **cash, receivables, NAV or buyer
standing**, or is the protein mechanic cosmetic?

## Settlement accounting (static trace)

| Surface | Protein value | Test-weight value |
| --- | --- | --- |
| Harvest lot book value | whole-field only (`maltingFactor` in `settledValueFactor`, crop-completion-harvest.ts:1367-1379); zoned path none | grade haircut in `valueCentsPerUnit` (crop-zones.ts:1384-1390) |
| Inventory NAV (holding) | reads lot `valueCents` (`scoring.ts#computeNav` via `navAssetTotalCents`) | same |
| Forced-liquidation NAV | 0.85 inventory haircut (`FORCED_LIQUIDATION_HAIRCUTS`) | same |
| Spot cash | grade only: `malting` 0 vs `feed` 12% (`settledLotPriceCents`) | `US No. 2` −2% |
| Elevator cash | +150 c/bu in-spec, −40 c/bu failed spec — requires `lot.grade ∈ {malting, feed}` and a harvest report spec (logistics.ts:1826-1865) | via grade |
| Specialty cash | +150 / −40 under a signed `malting_barley` contract (markets-specialty.ts:1525-1548) | via grade |
| Receivables | forward/deferred sale settlement only (`marketing-contracts.ts#settleDueCollections`); no quality term | no |
| Buyer standing | `recordBuyerSale` on spot; quality does not enter standing | no |

Conclusion: protein value is **not cosmetic on the whole-field path** (it flows into lot value → NAV → cash at
the elevator/specialty outlet), but it is **cosmetic on the shipped zoned path**: no lot ever carries a
protein spec or a malting grade, so no cash, receivable, NAV or standing effect can fire.

## 365-day probe

Attempted fixed-seed full-year run:

```
FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe bun src/farmbench/cli.ts run \
  --driver scripted_farm_year --seed 1 --years 1
```

Observed: no stdout after **600 s**, stderr only `{"level":"info","message":"run started","tool":"scripted_farm_year"}`,
process terminated by timeout (SIGTERM). No score or lot evidence was produced.

This matches the documented cost of the 1 m grid: `lat.md/validity.md#Calibration and performance` records a
live grid Night tick on the order of two seconds against a 50 ms nominal budget. A full 365-day run is therefore
not a lightweight probe in this environment; no runtime NAV/cash comparison is claimed here.

## Probes that did run (fixed seed 1)

1. `play --seed 1 --commands '["call {\"name\":\"get_observation\",\"args\":{}}"]'`
   → observation has no `sales` key on day 1.
2. Engine probe `createRun({seed:'1'})` + `buildSalesObservationSlices`:
   - full draft (no budget) = 6,674 chars: `saleableLots 2,976`, `buyerStanding 1,279`,
     `assetSales 856`, `elevator 1,214`, `buyerTerms 275`;
   - bounded = `undefined` (900-char budget, `SALES_SLICE_CHAR_BUDGET`).
3. One synthetic barley lot (`grade:'US No. 1'`, 11.2% protein, 50.2 lb/bu):
   `saleableLots` = **917 chars** > 900 → bounded result `undefined`.
4. `play --seed 1`, `get_quality_schedule {cropId:'barley', cumulativeQuality:0.7}` → `OK`, schedule and
   `maltingPremiumCentsPerBu:150`.
5. `play --seed 1`, `get_malting_n_guidance` matrix → only `{}` and `{seedLotId}` accepted;
   `fieldId`/`soilNSupplyLbAc`/`nitrogenTiming` rejected.
6. `play --seed 1`, `sell_spot` in the morning → `PHASE_NOT_ALLOWED`; in the evening with `priceCents` →
   `CALLER_PRICING_IGNORED`; with `priceCentsPerBu` → handler reached (`no inventory lot for barley`).

## What works

The deterministic engine and the sale-side accounting are consistent: booked value, NAV and payable all read
the same persisted lot records, and a caller cannot override the price. Moisture, sprout, DON and exposure
losses settle through the same lot on both harvest paths.

## What is broken or missing

- No complete 365-day probe could be produced within the operator's constraints (compute), so the season-level
  NAV claim rests on the static accounting trace.
- On the shipped zoned path, protein has no settlement effect at all (stages 3–5).
- The observation cannot show the value that does settle because `saleableLots` is pruned (stage 1).

## Fix

- Fix the zoned protein chain (stage 5) and the sales budget (stage 1); then a fixed-seed season probe becomes
  meaningful.
- Add a fast, bounded season probe (e.g. a reduced-grid or 30-day fixture) to the operator toolset so audits do
  not need a 10-minute-plus full-grid run.

## Evidence

- File/symbol: `scoring.ts#computeNav`, `#FORCED_LIQUIDATION_HAIRCUTS`;
  `crop-completion-harvest.ts#applyHarvestCompletion`; `crop-zone-commit.ts#settleZonedHarvest`;
  `market-sale-paths.ts#settledLotPriceCents`; `logistics.ts#settle_elevator` handler;
  `markets-specialty.ts#settle_specialty_contract` handler; `buyer-standing.ts#recordBuyerSale`.
- Probes 1–6 above; full-year probe timed out at 600 s.
