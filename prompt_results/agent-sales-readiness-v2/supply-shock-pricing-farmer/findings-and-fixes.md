# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Supply shocks are input-only; no output commodity is ever re-quoted

- **Where:** `src/farmbench/catalog/data/supply-shocks/shocks.json` (categories
  `fuel`, `fertilizer`, `soil_amendment`, `utility`, `parts`, `grid`, `bridge`,
  `broadband`); `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext`
  (`context: 'input-cost'`, `salePriceEffect: 'none'`); no reference in
  `src/farmbench/engine/markets.ts` or `market-sale-paths.ts`.
- **Observed:** an active shock can raise an input quote and ration an order, but
  it never moves a crop/livestock sale quote. The persona's "which enterprises to
  sell and when" has no shock signal; only the cost side is modelled.
- **Fix:** if output shocks are intended, add commodity categories (e.g. `corn`,
  `soybean`) to the shock catalog and apply `supplyShockPriceMultiplier` inside
  `spotQuoteForLot`/`settledLotPriceCents` with an explicit `salePriceEffect`
  flag; otherwise document the input-only contract in the agent's quote readout so
  the absence is visible rather than inferred.

## F2 (Low) — Supplier price-shock magnitudes are provisional literals

- **Where:** `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY`
  (0.2), `#SUPPLIER_PRICE_SHOCK_PCT` (25), `#SUPPLIER_STRIKE_PROBABILITY` (0.15).
- **Observed:** no provenance row, calibration band or observation tags them; the
  catalog shock rows at least carry `estimate`/`low`.
- **Fix:** register them with a source/provenance row and a calibration band, and
  expose them beside `priceShockApplied` in the quote readout. Keep values.

## F3 (Low) — No committed probe of a shocked-input decision

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** the yearly lottery means shocks are seed-dependent and may be
  absent in a given reference seed; the effect on an enterprise decision is not
  recorded.
- **Fix:** add a deterministic paired lens that injects a fixed shock record
  (`createSupplyShockRecord` with an override) and compares input-cost-aware
  ordering against a naive order; regenerate the reference.

## Non-findings (checked, no defect)

- `rollSupplyShocks` is seeded and called once per year by the live system.
- Records are dated, typed and expire.
- Multipliers are floored at 1 and stack multiplicatively; rationing takes the
  tightest cap and reaches order fill.
- Caller prices are rejected on both purchase and sale paths.
