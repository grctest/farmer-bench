# Stage 7 - Caller-price rejection

**Question:** is a caller-supplied macro-adjusted price rejected in favour of
the engine quote?

## The loop

The persona's model may hallucinate a price field on an order or sale. The
harness must ignore it, tell the caller it was ignored, and settle the engine
number.

## What works

- **Input orders.** `order_input`'s handler (`tools/registry/inputs.ts`, lines
  165-418) reads product, quantity, supplier, variety, delivery day, seed-lot
  options and `supplierStockUnits` - never a price. Its schema advertises the
  shared read-only ignored keys (`inputActionSchema` at line 56 spreads
  `READ_ONLY_IGNORED_ARG_KEYS`, which includes `priceCents`, `price_cents`,
  `price`, `priceCentsPerUnit` and `price_per_unit`).
- **Dispatcher echo.** `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs`
  (lines 158-184) compares supplied keys against
  `REJECTED_PRICE_ARG_KEYS` minus `PRICE_ARGS_USED_BY_TOOL`, and appends any
  missing ones to `ignoredArgs`. It runs on the `invokeTool` path (line 1061)
  and inside `invokeToolCore` (line 1709), so direct and dispatcher calls share
  the rule.
- **Sale paths.** `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (line 221) is the
  canonical caller-price alias set; `sell_spot` echoes them via
  `tools/registry/markets-tool-sell-spot.ts` (line 106), and
  `engine/markets.ts#sellSpotLot` settles at the authoritative grade-adjusted
  quote unless the caller marks the price engine-derived (sample-grade lots
  always use the engine quote).
- **Provider schemas.** `tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  filters `REJECTED_PRICE_ARG_KEYS` out of generated schemas (line 1414),
  keeping only keys in `PRICE_ARGS_USED_BY_TOOL`.

## Probe

Seed-1 dispatcher probe, evening session:

```
order_input { product:'fertilizer-n', quantity:100, priceCents:1 }
-> code PARTIAL_FILL
   unitPriceCents 59     (the engine board quote)
   ignoredArgs ['priceCents']
```

The caller's 1c price was not used and was reported back.

## What is broken or missing

Nothing. The one nuance is that price aliases are *accepted and echoed*, not
hard-rejected; that is the documented echo contract
(`lat.md/tool-domains.md` "Ignored argument policy"), so it is correct.

## Verdict

**Works.** No caller can set or skip the macro move or the input price.

## Evidence

source-verified: `tools/registry/inputs.ts#inputsToolEntries`,
`runner/dispatcher.ts#assertSourceDerivedArgs`,
`tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`,
`engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `#sellSpotLot`.
probe (dispatch): seed-1 session, `order_input` with `priceCents`.
