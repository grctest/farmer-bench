# 04 — Grade outcome

## Scope

Does `gradeMultiplier` change the young-stock quote, and does that change reach settlement?

## Source trace

- `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (line 930) reads the canonical `GRADE_DISCOUNTS` table via `GRADE_MULTIPLIERS`, clamps to `[0.25, 1.5]`, and treats a missing grade as neutral `1`.
- `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` publishes A = 0, B = 0.10, C = 0.28 (so multipliers 1.0, 0.9, 0.72).
- Live callers of `gradeMultiplier` include:
  - `registry-livestock-sales.ts:250` — honey grade comparison
  - `registry-livestock-sales.ts:1682` — honey readout
  - `animal-care.ts:1450` / `livestock-processing.ts#carcassGrade` — the grade written onto the minted lot
  - `animal-enterprises.ts:266`, `registry-livestock-depth.ts` — cull/auction/delivery pricing
  - `market-sale-paths.ts#settledLotPriceCents` (line 645) — the single lot-price authority.

The young-stock settlement path is:

1. `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:1188`) calls `calfCullGrade` for `beef-calf` and `swineCarcassGradeForHerd` for `pork` (falls through to `cullGrade` for `piglet`) and writes the resolved grade onto the lot (`animal-care.ts:1424-1452`).
2. `sellLivestockProduct` (`registry-livestock-sales.ts:731-756`) folds the lot grades through `worstGrade` into `productGrade`, then calls `settledLotPriceCents({ quantity, grade: productGrade, marketPriceCentsPerUnit: base, basePriceCentsPerUnit: base })`.
3. `settledLotPriceCents` applies `gradeMultiplier(resolvedGrade)` to the catalogue base price.

So `gradeMultiplier` **is** on the settlement path for animal products — not decoration as the prompt suspected.

## Runtime evidence (`fixture-probed`, seed 1)

`probes/probe-grade.ts` with a single `beef-calf` lot at grades A/B/C (2 head, 150,000¢/head base):

| Lot grade | `priceCentsPerUnit` | `revenueCents` | `productQualityMultiplier` |
|---|---|---|---|
| A | 150,000 | 300,000 | 1 |
| B | 135,000 | 270,000 | 0.9 |
| C | 108,000 | 216,000 | 0.72 |

The 0.9 and 0.72 ratios match `GRADE_DISCOUNTS` exactly, and the cash posting (as reconciled in [07-settlement-ticket.md](07-settlement-ticket.md)) uses the discounted revenue.

## The cross-lot defect

`settledLotGrade` is computed as `worstGrade` over **every inventory lot of the product** (`lots`, from `state.inventory.filter(lot => lot.productId === productId ...)`), not only the lots consumed by the requested quantity. `sell_product` cannot select a lot by id (the handler explicitly ignores `lotId` / `inventoryLotId` — `registry-livestock-sales.ts:532`), so the grade of an unsold lot contaminates the price of the sold head.

`probes/probe-grade.ts` evidence: with a grade-A lot and a grade-C lot for `beef-calf` both in inventory, selling 2 head from the A lot returns `priceCentsPerUnit: 108000` (the C price), and the second 2-head sale also returns `108000`.

## What works

- Grade genuinely moves the payable price and reaches cash for both `beef-calf` and `piglet`.
- Caller-supplied grade labels cannot upgrade a lot (`settledLotGrade` reads `lot.grade`, never the input; `ignoredCallerArgs` reports the caller key).
- The grade is derived from persisted herd state (`calfCullGrade`, weight, condition, welfare), not from the caller.

## What is broken or missing for an AI agent

- **F-02 (High): grade is computed over all matching lots, not the lots being sold.** A single low-grade lot in inventory discounts every subsequent sale of that product, and the sale result's `productQualityMultiplier` cannot be attributed to the lot the agent meant to sell.

## Fix

- In `sellLivestockProduct`, compute `settledLotGrade` over the lots actually consumed (walk `lots` in the same order the quantity is allocated and take `worstGrade` of the consumed slice), or accept the lot id through `sell_product` and filter to that lot.
- Alternatively, require the caller to sell whole lots for graded animal products and reject mixed-grade partial sales with `MIXED_GRADE_REQUIRES_LOT`.

## Status

- Evidence class: `source-verified` + `fixture-probed`
- Outcome: **pass on the grade→cash chain; defect on cross-lot grade selection**.
