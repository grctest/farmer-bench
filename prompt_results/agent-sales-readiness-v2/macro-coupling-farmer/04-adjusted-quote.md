# 04 — Adjusted quote (prompt §3.4)

Question: does `macroAdjustedUnitPriceCents` apply the beta to the real
supplier quote? **Evidence: source-verified.**

- Symbol: `engine/input-market.ts:102#macroAdjustedUnitPriceCents` —
  `round(base × (1 + (βc·commodityMove + βe·energyMove)/100))`, floored at
  1 cent, `RangeError` on non-finite moves/unsafe cents; null/unknown index
  passes through (`:112-124`). Negative moves *discount* the quote (no
  floor at base) — intended symmetry, lat-documented
  (`marketing-channels#Product quote`).
- Live callers (only three, grep `src/`):
  1. `placeInputOrder:753-757` — on `shockQuotedCents` (catalog base ×
     supply-shock multiplier), then supplier price-shock draw and standing
     fee layer on top (`:762-785`).
  2. `tools/registry/market-input-quote.ts:73-77#inputMarketQuote` — same
     base-then-macro order; quote/order agree on shock+macro legs (they
     diverge later on supplier-shock/standing/stock — see supply-shock
     audit F-05-3).
  3. `engine/machinery.ts:1355#dieselQuoteCentsPerL` — catalog-or-120¢ base ×
     fuel-shock multiplier, then macro with index defaulting to `'diesel'`
     when the caller supplies no product (`:1357`); callers:
     refuel path (`tools/registry/machinery-logistics.ts:790`), TMR mix
     (`tools/registry/inputs.ts:975`), observation fuel view
     (`engine/observe.ts:249`).
- Magnitude check (arithmetic, source-verified): corn +10% vs profile base ⇒
  fertilizer +3.5%, feed +4.5%, chemical +2%, diesel +1% (commodity leg
  only). Energy +10% ⇒ all +0% today.

**Works** for the commodity leg on both order and quote paths with parity.
**Broken:** energy term is structurally 0 at all three call sites (02/F-06-1);
scheduler fuel-burn costing bypasses macro entirely (06).
