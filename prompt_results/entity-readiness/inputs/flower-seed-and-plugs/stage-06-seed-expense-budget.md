# Stage 6 — Seed expense and the enterprise budget

## Scope

Verify `seedCostCentsPerAcre`, `cropEconomicIndicators` and `provenanceGaps` compute a
source-derived seed expense for the flower crops; that `grossRevenueCentsPerAcre` uses the
bunch basis (not an oilseed bushel basis); and that the expense posts once through
`postLedgerEntry` and reaches `scoreFarmRun` / `computeNav`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Seed expense authority | PASS | `src/farmbench/catalog/economics.ts#seedCostCentsPerAcre` (line 84) finds `seed-${cropId}` and multiplies each `seed_rates` unit × `base_price.amount_cents` |
| Flower seed cost | PASS | cut_flowers: 45,000 × 8 = 360,000 c/ac; sunflower_flowers: 18,000 × 12 = 216,000 c/ac. (Bulk discount is not modelled in this catalog indicator; it applies at order time.) |
| Gross revenue basis | PASS | `#grossRevenueCentsPerAcre` (line 56) requires `base_price.unit` to match the yield unit before `/` → `bunch` matches `bunch/ac` → 12,000 × 650 = 7,800,000 c/ac; 5,400 × 900 = 4,860,000 c/ac |
| Indicators | PASS | `#cropEconomicIndicators` (line 162) returns gross, seed, N, variable cost, margin, break-even, seed share; flowers produce non-null values |
| Provenance gaps | PASS | `#provenanceGaps` (line 198) reports all 7 fields as estimate/low for both flower crops |
| Order-time debit | PASS | `placeInputOrder` posts `prepaid_expenses` debit / `cash` credit once |
| Delivery posting | PASS | `deliverDueInputOrders` posts `inventory` debit / `prepaid_expenses` credit once (asset swap, no expense) |
| Plant-time expense | PASS | whole-field `postPlantingSeedExpense` (`registry-work-order-planting.ts:524`) posts `seed` debit / `inventory` credit once, using the consumed lot's value; zoned path does the same at line 2270 |
| Scheduler expense | PASS | `scheduler/index.ts:1465-1525` settles queued orders exactly once, sets `seedSettled: true`, marks `seed` debit |
| Double-posting guard | PASS | `seedSettled` and the `inputMarketSeedConsumption.workOrderIds` list make replay idempotent (`ALREADY_CONSUMED`) |
| Profit/loss reach | PARTIAL | ledger postings feed cash/NAV/scoring generically through `postLedgerEntry`; no flower-specific assertion or test exists (committed-artifact) |
| Seed cost share | note | 360,000 / 7,800,000 = 4.6% (cut_flowers); 216,000 / 4,860,000 = 4.4% (sunflower_flowers) |

## Trace

1. `src/farmbench/catalog/economics.ts#cropEconomicIndicators` reads the flower `CropDefinition`
   (bunch units) and `seed-*` product (seeds unit).
2. `grossRevenueCentsPerAcre`: `12,000 bunch/ac × 650 c/bunch` = 7,800,000 c/ac (cut_flowers).
   Oilseed `sunflower` is a separate crop (`lb` basis); no shared alias.
3. `seedCostCentsPerAcre`: flower SKU price 8 c/seed is > the 1 c floor, so the
   floor-price fallback does not fire; seed expense is the direct rate × price.
4. Runtime: `order_input` → `placeInputOrder` → prepaid/cash. Morning delivery →
   inventory/prepaid. `plant_field` binding consumes the lot and posts `seed` /
   `inventory` via `postPlantingSeedExpense`. If queued, the scheduler posts the same
   `seed` / `inventory` entry when it activates and sets `seedSettled`.
5. `postLedgerEntry` (`src/farmbench/engine/ledger.ts`) updates the shared ledger; cash,
   NAV and score read that ledger.

## Findings

- **FLW-12 (Low)** — `seedCostCentsPerAcre`/`cropEconomicIndicators` do not reflect the
  supplier bulk discount a real order receives (4/etc. %); the plan margin is slightly
  pessimistic but not wrong.
- **FLW-13 (Low)** — no flower seed-expense assertion appears in the committed test suite
  (committed-artifact check); runtime behavior is inferred from generic ledger paths.
- The bunch basis is correct and is not confused with the oilseed `sunflower` pound basis
  (verified `isFlowerCropId('sunflower') === false` and unit-gated
  `grossRevenueCentsPerAcre`).

## Fixes

- Have `cropEconomicIndicators` optionally accept the supplier bulk tier (already in the
  product manifest) so the planning seed cost matches order-time economics.
- Add a focused regression test: prime a seed state with `seed-cut_flowers`, complete a
  plant order, assert one `seed` ledger debit equal to the consumed lot value and that
  `computeNav`/`scoreFarmRun` reflect it once.

## Regression scenarios

- Positive: after ordering and planting 1 ac of cut_flowers, the ledger has exactly one
  `seed` debit of 324,000 c (order-time bulk price) and no duplicate on a replayed order.
- Negative: a malformed product (missing `base_price`) makes `seedCostCentsPerAcre` return
  `null` rather than a guessed value; a non-matching unit returns `null`.

## Status

- Evidence class: **source-verified** for catalog economics; **committed-artifact** for test coverage
- Runtime probe: not performed
- Outcome: **Fully functional for source economics; not runtime-verified**
