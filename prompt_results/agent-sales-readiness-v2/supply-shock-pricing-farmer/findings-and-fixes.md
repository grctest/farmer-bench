# Findings and fixes — Supply-shock-pricing farmer

Re-derived from current source. Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.

Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Published lens proof is a spot-price proxy, not a supply-shock call | 8 |
| F-02 | High | Catalog is input-only: no output-commodity shock can re-quote a sale | 2,4 |
| F-03 | Medium-High | Supplier price-shock event is fuel-only and absent from the read quote | 1,6 |
| F-04 | Medium | Substitute recovery hides rationing; severity is inert | 3,5 |
| F-05 | Medium | Raw schema JSON advertises a rejected caller price | 7 |
| F-06 | Low | Seed 1 day 1 rolls no shock | 1,2 |
| F-07 | Info (works) | Core shock mechanics are live and settle cash | 2-5,8 |

---

## F-01 — High — Published lens proof is a spot-price proxy, not a supply-shock call

- **Evidence:** `marketLens` sets `market.corn price` 560/300 and runs `sell_spot` (`lifecycle-drivers-environmental.ts:630-655,1061-1064`); artifact row `supply-shock-pricing-farmer` has `pass:true, deltaCents:13948` and no `proxy` flag.
- **Effect:** A cosmetic shock channel would pass the published gate.
- **Fix:** Replace with a shock-driven counterfactual; set `proxy:true` on any spot-price lane.
- **Stage docs:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — High — Catalog is input-only: no output-commodity shock can re-quote a sale

- **Evidence:** `catalog/data/supply-shocks/shocks.json` has only fuel/fertilizer/parts/grid/bridge/broadband; `supplyShockPriceMultiplier` returns 1 for an unknown category (runtime-probed).
- **Effect:** The persona cannot re-quote a sale from a shock; only input cost is shock-aware.
- **Fix:** Add an output category + product mapping and feed it into `spotQuoteForLot`.
- **Stage docs:** [stage-2-shock-rolling.md](stage-2-shock-rolling.md), [stage-4-price-multiplier.md](stage-4-price-multiplier.md)

## F-03 — Medium-High — Supplier price-shock event is fuel-only and absent from the read quote

- **Evidence:** Only `fuel_terminal` has `price_shock_events:true` (manifest:99-108; diesel supplier fuel.json:11); `inputMarketQuote` (market-input-quote.ts:54-144) omits the seeded 20%/25% draw present in `input-market.ts:715-732`.
- **Effect:** Observed fuel quote can differ from paid price; fertilizer events never fire.
- **Fix:** Share one seeded quoter between order and read paths; flag a fertilizer supplier.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-6-input-market-wiring.md](stage-6-input-market-wiring.md)

## F-04 — Medium — Substitute recovery hides rationing; severity is inert

- **Evidence:** Probe: 75% cap + "manure" → 100% availability; `severity` stored but unused by multiplier/rationing helpers (supply-shocks.ts:58-61,109-141).
- **Effect:** A rationing notice may never fire despite an active shock; magnitude is decorative.
- **Fix:** Publish pre-recovery availability; fold severity into magnitude or label it descriptive.
- **Stage docs:** [stage-3-shock-record.md](stage-3-shock-record.md), [stage-5-rationing.md](stage-5-rationing.md)

## F-05 — Medium — Raw schema JSON advertises a rejected caller price

- **Evidence:** `input-schema-fallbacks.json` `tools.sell_spot` includes `priceCents`; TS filter `fallbackArgKeysFor` removes it (input-schema-fallbacks.ts:881-899).
- **Effect:** Schema consumers can attempt a price the handler rejects.
- **Fix:** Regenerate JSON from the TS filter and pin parity.
- **Stage docs:** [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## F-06 — Low — Seed 1 day 1 rolls no shock

- **Evidence:** Runtime probe: `rollSupplyShocks` seed 1 day 1 → `[]`; seeds 10/13/... roll shocks.
- **Effect:** A seed-1 audit cannot demonstrate a live re-quote at the opening.
- **Fix:** Document quiet openings or use a seed/day that rolls.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-2-shock-rolling.md](stage-2-shock-rolling.md)

## F-07 — Info (works) — Core shock mechanics are live and settle cash

- **Evidence:** `createSupplyShockSystem` live at systems.ts:107-114; refund posting at supply-shocks.ts:449-499; multiplier 1.8 probed.
- **Effect:** Input-shock edge is reachable even though evidence is weak.
- **Fix:** Preserve when fixing F-01/F-02.
- **Stage docs:** [stage-2-shock-rolling.md](stage-2-shock-rolling.md), [stage-3-shock-record.md](stage-3-shock-record.md), [stage-4-price-multiplier.md](stage-4-price-multiplier.md), [stage-5-rationing.md](stage-5-rationing.md), [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## Recommended fix order

1. **F-01** — Published lens proof is a spot-price proxy, not a supply-shock call.
2. **F-02** — Catalog is input-only: no output-commodity shock can re-quote a sale.
3. **F-03** — Supplier price-shock event is fuel-only and absent from the read quote.
4. **F-04** — Substitute recovery hides rationing; severity is inert.
5. **F-05** — Raw schema JSON advertises a rejected caller price.
6. **F-06** — Seed 1 day 1 rolls no shock.

## Stale or absent symbols recorded

- F-01: Published lens proof is a spot-price proxy, not a supply-shock call
