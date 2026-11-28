# Findings and fixes — Supply-shock-pricing farmer

Re-derived against current `src/`, `lat.md/` and the committed reference artifact. Evidence classes: **source-verified** (file/symbol + live-caller chain), **runtime-probed** (Node 26 TS-transpile loader, seed 1), **committed-artifact**. No bun: full dispatcher probes were not run; no model provider invoked.

## Summary table
| ID | Severity | Finding | Stage | Status |
|---|---|---|---|---|
| F-01 | High | Published lens proof is a corn spot-price proxy, not a shock call | 8 | OPEN |
| F-02 | High | Catalog is input-only; no output-commodity shock re-quotes a sale | 2,4 | OPEN |
| F-03 | Medium-High | Supplier price-shock fires on order path but not the read quote; only fuel supplier flagged | 1,6 | OPEN |
| F-04 | Medium | Substitute recovery hides rationing; severity is inert | 3,5 | OPEN |
| F-05 | Low | Seed 1 day 1 rolls no shock | 1,2 | OPEN |
| F-06 | Low | Raw schema JSON still lists a rejected caller price (filtered at runtime) | 7 | PARTIALLY FIXED |
| — | Info (works) | Core shock mechanics are live and settle real cash | 2-5,8 | VERIFIED |

---

## F-01 — High — Published lens proof is a spot-price proxy
- **Evidence (source-verified + committed-artifact):** `marketLens('supply-shock-pricing-farmer','market.corn price',560,300)` transforms only the corn spot price and runs `sell_spot` (`runner/lifecycle-drivers-environmental.ts:630-655,1061-1064`); artifact row seed 3 `deltaCents:13948, pass:true` with no `proxy` flag, although `LensCounterfactualSpec.proxy` and `proxyLens()` exist (`:199-200,224-244,1453-1456`).
- **Effect:** A cosmetic shock channel passes the published gate.
- **Fix:** Replace with a shock-driven paired counterfactual; set `proxy:true` on any lane that remains a priced proxy; regenerate the reference artifact.
- **Stage doc:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — High — Catalog is input-only
- **Evidence (source-verified + runtime-probed):** `catalog/data/supply-shocks/shocks.json` has only fuel/fertilizer/parts/grid/bridge/broadband; `supplyShockPriceMultiplier([fertRecord],'output_commodity') → 1`.
- **Effect:** The persona cannot re-quote a sale from a shock; only input cost is shock-aware.
- **Fix:** Add an output category + crop/product mapping and feed it into `engine/markets.ts#spotQuoteForLot`.
- **Stage docs:** [stage-2-shock-rolling.md](stage-2-shock-rolling.md), [stage-4-price-multiplier.md](stage-4-price-multiplier.md)

## F-03 — Medium-High — Supplier price shock omitted from the read quote
- **Evidence (source-verified + runtime-probed):** `engine/input-market.ts:715-732` applies 20%/25% on a seeded order-path draw (`supplierQuotedUnitPriceCents(500,100,true,25) → 625`); `tools/registry/market-input-quote.ts:70-77` omits it. Only `fuel_terminal` has `price_shock_events:true` (`catalog/data/products/manifest.json:99-108`).
- **Effect:** Observed fuel quote can differ from paid price; fertilizer events never fire.
- **Fix:** Share one seeded quoter between order and read paths; flag a fertilizer supplier.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-6-input-market-wiring.md](stage-6-input-market-wiring.md)

## F-04 — Medium — Substitute recovery hides rationing; severity inert
- **Evidence (runtime-probed + source-verified):** 75% cap + `manure` → available 100, shortfall 0, `substituteUsed:true`; `severity` stored at `supply-shocks.ts:58-61` but unused by `:109-141`.
- **Effect:** A rationing notice may never fire despite an active shock; magnitude is decorative.
- **Fix:** Publish pre-recovery availability; fold severity into magnitude or label it descriptive.
- **Stage docs:** [stage-3-shock-record.md](stage-3-shock-record.md), [stage-5-rationing.md](stage-5-rationing.md)

## F-05 — Low — Seed 1 day 1 rolls no shock
- **Evidence (runtime-probed):** `rollSupplyShocks(seed '1', year 0, day 1) → []`; seeds 10/13/16 roll.
- **Effect:** A seed-1 opening audit cannot demonstrate a live re-quote.
- **Fix:** Document quiet openings or use a rolling seed/day in the audit.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-2-shock-rolling.md](stage-2-shock-rolling.md)

## F-06 — Low — Raw schema JSON still lists a rejected caller price (PARTIALLY FIXED)
- **Evidence (source-verified + runtime-probed):** raw `input-schema-fallbacks.json` lists `priceCents` under `sell_spot`, but `fallbackArgKeysFor('sell_spot')` removes it and the handler echoes it in `ignoredArgs` (`markets-tool-sell-spot.ts:95,194`). The live schema is clean.
- **Effect:** Only source/provider-schema parity drift; no settlement exploit.
- **Fix:** Regenerate raw JSON from the TS filter and pin parity in a gate.
- **Stage doc:** [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)

## Info (works) — Core shock mechanics are live and settle cash
- **Evidence (source-verified):** `createSupplyShockSystem` at `engine/systems.ts:110`; refund posting at `supply-shocks.ts:449-460`; multiplier 1.8 probe.
- **Fix:** Preserve while fixing F-01/F-02/F-03.

## Now-fixed / removed since the prior sweep
- Prior "Medium — raw schema advertises a rejected caller price" is resolved in the agent-facing schema; retained only as F-06 provenance nit.
- Prior "core shock mechanics dead?" suspicion remains disproven; no regression.

## Recommended fix order
1. F-01 lens proxy → 2. F-02 output category → 3. F-03 read/order parity → 4. F-04 recovery/severity → 5. F-05 audit seed → 6. F-06 schema parity.
