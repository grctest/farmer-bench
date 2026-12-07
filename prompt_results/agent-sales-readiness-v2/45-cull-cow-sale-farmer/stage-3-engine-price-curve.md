# Stage 3 — Engine price curve

Trace `defaultCullPriceCentsPerHead` and `cullPriceCurve`; does the curve drive a real quote?

## Evidence matrix

| Item | Symbol (file:line) | Class | Result |
|---|---|---|---|
| Base per-head price | `livestock-breeding.ts#defaultCullPriceCentsPerHead` (148-167) | source-verified | Works |
| Cull class curve | `livestock-ration.ts#cullPriceCurve` (1439-1477) | source-verified | Works |
| Settlement caller | registry-livestock.ts:2725-2737 (`curve.priceCentsPerHead`) | source-verified | Works |
| Observation caller | observe-views.ts:1056-1069 | source-verified | Works (advisory) |
| Cull-class discount table | `CULL_CLASS_DISCOUNT` (registry-livestock.ts:2577-2584) | source-verified | Works (duplicate of curve table) |

## Trace

`defaultCullPriceCentsPerHead` prices weight × per-kg × condition. `cullPriceCurve` multiplies by a class factor (prime 1, open_cow 0.72, dairy_cow 0.6, lame_ewe 0.55, aged_sow 0.4, spent_hen 0.25) and slides 5% per month late, floored at 50%. In settlement the curve result is used directly (registry-livestock.ts:2734-2737) after a catalog floor for spent hens.

## Agent view

- **Works:** the curve is authoritative at settlement, not decorative.
- **Broken:** the class factor table exists twice (`cullPriceCurve` internals and `CULL_CLASS_DISCOUNT`), so a future edit can desynchronise the downgrade check from settlement.
- **Fix:** export one table from the curve module and have the handler's downgrade check import it.
