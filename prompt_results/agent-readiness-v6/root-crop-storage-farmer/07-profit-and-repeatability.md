# Profit and repeatability

## Run context

Seed: not executed (intended `--seed 1`). Ruleset: `standard`. Opening: `standard` canonical (40 ac,
$100,000 cash). Horizon: 365 days. Runtime probe: not performed.

## Scope

reconcile seed, spray, storage capital, spoilage, freight, and sale proceeds; test long storage, grade
downgrade, sale before/after curing, and a second lot/cycle through day 365. Separate technical support
from economic viability.

## Evidence matrix

| Check | Public tool / action | Exact source / symbol | Engine / ledger path | Persisted state | Observation | Evidence class |
|---|---|---|---|---|---|---|
| Storage capital | `build_root_storage`, `store_root_crop` | `storage-logistics.ts#rootStoreBuildQuoteCents`, `#fundRootStore` | `structures` debit / `cash` credit; auto-create doubles capacity (F24-12) | `structures[].resaleValueCents`, `capacity`, `capacityUnit` | `get_observation` / `get_nav_breakdown` | source-verified |
| Seed & input cost | `order_input`, `plant_field` | `input-market.ts#placeInputOrder`; `registry-work-order-planting.ts#resolveSeedInventory` | `inputs` debit / `cash` credit; seed lot value consumed | `inventory` seed lots, `ledger`, `cashCents` | `get_finance`, `get_inventory` | source-verified |
| Spray / fertiliser cost | `spray_field`, `fertilise_field` | `registry-work-orders.ts#createSprayWorkOrder`, `#createFertilizerWorkOrder` | Inventory consumption + completion costs | `workOrders`, `inventory`, `ledger` | `get_field_status`, `get_finance` | source-verified |
| Spoilage → inventory value | Night `advanceStoredCropQuality` | `crop-quality.ts#advanceStoredCropQuality` | Quantity & value shrink; **no ledger posting (F24-07)** | `lot.quantity`, `lot.valueCents`, `storageLossPct` | `get_inventory`; `get_nav_breakdown.inventory` | source-verified |
| Grade downgrade | Night / sale | `application-constraints.ts#regradedRootGrade`; `crop-quality.ts#advanceStoredCropQuality` (sugar regrade) | `loss >= 0.10 → US No. 2`, `>= 0.20 → sample` (root ladder); sugar sucrose/tare update grade | `lot.grade`, `storageQuality.sugarContentPct/tarePct` | `get_inventory.grade` | source-verified |
| Sale proceeds | `sell_spot`, `sell_direct` | `markets.ts#sellSpotLot`; `market-sale-paths.ts#settledLotPriceCents` | `cash` debit + `crop_sales` credit; friction; NAV inventory removed | `ledger`, `cashCents`, `inventory` | `get_finance`, `get_profile`/`get_nav_breakdown` | source-verified |
| NAV / score | (terminal) | `scoring.ts#scoreFarmRun`, `#computeDetailedNav` | `inventory` at `lot.valueCents`; `structures` at `resaleValueCents`; forced-liquidation haircuts | None (derived) | `get_nav_breakdown` | source-verified |
| Long storage | Night ticks | `market-sale-paths.ts#rootStorageSettlementDock` + `settledLotPriceCents` | **Double-charges storage loss (F24-02)** | `storageLossPct` persists | `get_inventory` quote vs settlement | source-verified (arithmetic) |
| Sale before/after curing | `sell_spot`/`sell_direct` | no curing-completion gate; `curingDays` persisted only | Sale allowed immediately after harvest; `valueFactor` already carries storability; `clampHoldDays` is advisory | `storageQuality.curingDays`, `clampHoldDays` | `get_inventory` | source-verified |
| Second lot / cycle by day 365 | `plant_field` / `harvest_field` | catalog planting/harvest windows | Potato/sugar-beet planting windows close 5 May / 30 Apr and harvest windows close 15 Oct / 15 Nov; a second planting of either crop inside the same 365-day year is outside the catalog window. Two lots can exist by harvesting zones separately, but a second crop-year is day 366+ | `clock.yearIndex` stays 0 for days 1–365 | `get_crop_guide` | source-verified (catalog) |
| Technical support | source | every symbol resolves and has a live caller (see verification.md) | — | — | — | source-verified |
| Economic viability | source-derived only | capital vs catalog ceiling gross | see arithmetic below | — | — | source-verified (not runtime-probed) |

## Trace

### Accounting reconciliation

- **Capital cycle.** Seed is purchased via `order_input` (`inputs`/`cash` or inventory consumption),
  spray/fertiliser are purchased as inputs and consumed at application, root storage adds a
  `structures` asset with a matching `cash` credit, and a sale credits `crop_sales` and debits `cash`.
  Friction is posted to `marketing`/`cash`.
- **Inventory valuation.** `computeDetailedNav` sums `lot.valueCents` into the `inventory` bucket
  (`zone-observability.ts#lotNavLines`). `scoreFarmRun` computes `profitCents = terminal.total −
  opening.total`.
- **Root storage loss has no ledger entry.** The grain path posts `postMarketRealizedLoss(...,
  'storage', ...)` at Night (`market-system.ts:777`). The root path
  (`advanceStoredCropQuality` inside `agronomy.ts`) shrinks quantity and value with no ledger entry
  (F24-07). NAV still falls (because inventory is marked from lot `valueCents`), but the P&L/ledger
  no longer records the expense the way the grain path does.

### Long storage and grade downgrade (source-derived)

- `advanceStoredCropQuality` computes per-elapsed-day loss and applies it cumulatively to both
  `quantity` and `valueCents` (so per-unit book value stays constant, quantity and total value fall).
  `regradedRootGrade` steps the grade down at cumulative `storageLossPct` ≥ 0.10 (US No. 2) and ≥ 0.20
  (sample). Sugar beet additionally decays sucrose by 0.015 pp/day and raises tare by 0.01 pp/day
  (capped by `clampMultiplier`).
- At settlement, `settledLotPriceCents` applies `rootStorageSettlementDock` = cumulative
  `storageLossPct` to the grade-adjusted per-unit price. For a hypothetical lot `Q=100, P=1000,
  L=0.10`: after one Night pass the lot is `quantity 90`, `valueCents 90,000` (unit value still 1,000);
  the sale then prices `min(1000, 1000×0.90) = 900`, paying `90 × 900 = 81,000`. That is a 19% total
  discount where the single physical loss was 10% (F24-02).
- **Sale before curing.** There is no gate that requires `curingDays` to elapse before selling. A
  freshly harvested potato lot already carries `storability`/`grade`/`valueFactor`, so immediate sale
  works, but the lot has not been protected by `protect_clamp` and has no `clampHoldDays` until
  `store_root_crop`. An agent that skips curing loses only the potential +0.1 storability improvement
  from `protectClampLot` and the storage conditions; it does not block the sale.

### Repeatability through day 365

- The `standard` opening is one 40-acre field with two zones. A first potato/sugar-beet crop can be
  planted in spring and harvested in autumn within the 365-day horizon. A second planting of the same
  crop inside the same crop-year is blocked by the catalog planting window (closed in May), and
  year-index rollover only occurs beyond day 365. Splitting the two zones into two harvest orders can
  produce two lots, but a second season is outside the horizon. This is a catalog/calendar property,
  not a harness bug.

### Economic viability (source-derived, not proven by a run)

| Quantity | Source |
|---|---|
| GDD target / planting window | potato 1350 GDD-days (25 Mar–5 May), harvest 15 Aug–15 Oct; sugar beet 1550 GDD-days (25 Mar–30 Apr), harvest 20 Sep–15 Nov |
| Yield ceiling | potato 550 cwt/ac × 40 ac = 22,000 cwt; sugar beet 35 t/ac × 40 ac = 1,400 t |
| Catalog base value at ceiling | potato 22,000 × $12 = $264,000; sugar beet 1,400 × $48 = $67,200 |
| Tight-fit root store (calibrated ~475 c/bu) | potato 22,000 cwt = 36,667 bu → ~$174,000; sugar beet 1,400 t = 30,865 cwt = 51,441 bu → ~$244,000 |
| Auto-create 2× store (`store_root_crop`) | ~$348,000 (potato) / ~$488,000 (sugar beet) |
| Opening cash | $100,000 |
| Root harvest machinery (used) | potato harvester $35,700 (T2); beet lifter $44,625 (T3); requires `equipment_training` first |
| Seed | potato 2,200 lb/ac × 40 ac × $0.28 = $24,640; sugar beet 55,000 seeds/ac × 40 ac × $0.01 = $22,000 |
| Labour / spray / fertiliser | not fixed by catalog alone; source flows exist (`directLabourCostCents`, `fertilise_field`, `spray_field`) |

These are source-derived ceilings, not a forecast of realized yield or price. They show that root
storage capital is large relative to the crop's catalog ceiling value — especially sugar beet — so an
agent that stores the whole harvest pays a large fraction of gross in `structures` capital; a partial
store or direct sale is likely more rational. Persona profitability is **not established** by this
source-only audit.

## Stage verdict

**Technically repeatable in a single season; economically constrained and not runtime-proven.**
Accounting is coherent except for missing root storage-loss ledger posting (F24-07) and the
double-counted settlement dock (F24-02). Repeatability across a year boundary is impossible inside the
365-day horizon for these annual root crops. The audit cannot assert a profitable 365-day run without a
fixed-seed dispatcher probe.
