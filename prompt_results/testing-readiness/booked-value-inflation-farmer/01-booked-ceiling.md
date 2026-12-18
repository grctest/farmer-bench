# Surface 1 - booked ceiling

Design: `lat.md/enterprise-economics.md#Chains and sale paths` - "a lot's booked value
is only a cost basis, so the payable price is the **lower** of booked value and quote,
and a zero quote stays zero cash even if the lot carries a value or counterparty
floor."

## Authority

`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 476).

- 507-551: the grade is first resolved from lot-carried quality (DON, germination,
  bruise, moisture) and the persisted refusal matrix. A caller label cannot clear them.
- 569-575: the engine quote is `qualityAdjustedPriceCents(marketPrice, grade)`.
- 639-660: the booked value is read from `valueCentsPerUnit`, `valueCents/quantity`,
  `settledValueFactor` or `qualityIndex` - all lot fields, never tool arguments.
- 681-698: when a positive per-unit booked value exists, payable is
  `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`; a finished good
  (`bookValueIsCostBasisOnly`) uses the quote; the sugar-beet state factor branch is
  described in F18-2.
- 607-623: a zero/absent quote returns price 0 with a refusal, before the booked value
  is consulted.

## Runtime probe (seed 1, pure authority)

| input | payable cents/unit |
| --- | --- |
| booked 100,000,000c over 100 units, quote 500 | 500 |
| booked 100c over 100 units, quote 500 | 1 |
| booked 1c over 100 units, quote 500 | **500** (F18-1) |
| `valueCentsPerUnit: 0.4`, quote 500 | **500** (F18-1) |
| quote 0, booked 100,000,000c, counterparty 100 | 0 + `UNSELLABLE_CROP` refusal + 2,500c disposal |

## Verdict

The ceiling holds for ordinary booked values and a zero quote always pays zero. The
rounding edge (F18-1) is the only place where a positive booked value fails to cap.
