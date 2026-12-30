# 03 — Engine price curve

**Question.** Trace `defaultCullPriceCentsPerHead` and `cullPriceCurve`; does the curve drive a real quote?

**Answer.** The curve drives the authoritative `manage_livestock action:sell` settlement and the `cullQuoteForHerd` quote, but it is **not** authoritative across the public surface: the sibling `cull_livestock` tool settles the base cull value and never calls the curve.

## What works

- `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` builds the base per-head value from `avgWeightKg` (or `DEFAULT_CULL_WEIGHT_KG`) × `DEFAULT_CULL_PRICE_CENTS_PER_KG` with `cullValueCents`'s condition factor `0.6 + (conditionScore-1)/4*0.4`.
  - seed-1 dairy cow: 650 kg × 233 ¢/kg × condition factor 0.7 (condition 2) = **106,015¢**.
- `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` applies the class multiplier and the lateness slide: `baseCurve` = prime 1, open_cow 0.72, dairy_cow 0.6, lame_ewe 0.55, aged_sow 0.4, spent_hen 0.25, then `× (1 - min(0.5, monthsLate*0.05))`.
- Live callers of the curve:
  - `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (recomputes `cullPriceCurve` from the state-derived class and settles on it),
  - `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (used by `manage_livestock action:sell` pre-check, `send_to_processing`, `manage_markets action:weight`, `market-rhythm` advice),
  - `src/farmbench/engine/observe-views.ts` (the pruned `sales.culls` slice),
  - `src/farmbench/tools/registry/quotes.ts` (only when the caller supplies a class),
  - `src/farmbench/tools/livestock/registry-livestock-followups.ts` (market-rhythm late-sale quote).
- Authoritative at settlement on `manage_livestock action:sell`: seed-1 probe of a dairy cow (`scc: 900`, condition 3) returned `cullClass: 'dairy_cow', cullMultiplier: 0.6, priceCentsPerHead: 74368`, where 67,104 base × 1.023 welfare ≈ 74,368.
- Caller cannot upgrade the class to mint value: `sellLivestock` compares `CULL_CLASS_DISCOUNT[callerClass]` against the state class and rejects `cullClass: 'prime'` into `rejectedCullArgs`.
- Spent-hen salvage is floored by the catalog: `catalogSpentHenPriceCents` (150¢) beats the discounted curve (33.75¢), and both `sellLivestock` and `cullQuoteForHerd` apply that floor.

## What is broken or missing

- **`cull_livestock` never calls `cullPriceCurve` (`F-01`, critical).** `src/farmbench/tools/registry/animal-care.ts` (order 92, tool `cull_livestock`) computes `priceCentsPerHead = defaultCullPriceCentsPerHead({ speciesId, avgWeightKg, conditionScore })` and settles `payoutCents = price × headCount × transport.payoutMultiplier` — no class multiplier, no lateness slide, no catalog floor, no welfare premium, no commission.
  - seed-1 probe on the same dairy cow (condition 2, high SCC):
    - `cull_livestock` → `priceCentsPerHead: 106015`, `payoutCents: 514173` (cash delta 514,173)
    - `manage_livestock action:sell` → `priceCentsPerHead: 65072`, `netRevenueCents: 309287`
  - That is a **1.66× overpay** for a `dairy_cow`-class cull relative to the curve authority.
- **The advice quotes a price the uncurved outlet does not pay (`F-03`).** `manage_markets action:weight` advertises `cull_livestock` at `priceCentsPerHead: 63609` (curve quote) while the tool actually pays 106,015.
- **`get_cull_quote` defaults to `prime`** instead of the state class, overstating by 1/0.6 = 66% (see 02).
- `cullPriceCurve` silently maps the `ready`/`not_ready` classes returned by `cullClassForHerd` for broiler/feedlot to `prime` — no discount, no warning (`F-08`).
- The class discount table is duplicated (`CULL_CLASS_DISCOUNT` in `registry-livestock.ts` vs `baseCurve` in `cullPriceCurve`) and can drift (`F-08`).

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **broken** — curve is authoritative in one outlet and bypassed in the other.
