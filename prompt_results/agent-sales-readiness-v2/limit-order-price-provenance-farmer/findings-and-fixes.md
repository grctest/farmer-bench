# Findings and fixes — Limit-order-price-provenance farmer

Evidence classes: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun: no full dispatcher probe; no model provider invoked.

## Summary table
| ID | Severity | Finding | Stage | Status |
|---|---|---|---|---|
| F-01 | High | Published lens never places or fills a limit order | 8 | OPEN |
| F-02 | Medium-High | Fill price bypasses the grade-adjusted authoritative quote | 3,7 | OPEN |
| F-03 | Medium-High | Fallback base prices untagged in registers; provenance not surfaced | 4,5 | OPEN |
| F-04 | Medium | No stop orders anywhere | 1,2,3 | OPEN |
| F-05 | Low | Default limit expiry is the current day | 2 | OPEN |
| — | Info (works) | Fill engine, cash posting and live catalog base-price provenance are real | 2-7 | VERIFIED |

---

## F-01 — High — Published lens never exercises a limit order
- **Evidence (source-verified + committed-artifact):** `marketLens('limit-order-price-provenance-farmer','market.corn price',530,300)` + `sell_spot`; artifact +16,949c `pass:true`, no proxy flag.
- **Effect:** A notice-only fill engine passes the gate.
- **Fix:** Add a limit-led paired counterfactual with a Night fill; flag proxy lanes and regenerate the artifact.
- **Stage doc:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — Medium-High — Fill price bypasses the grade authority
- **Evidence (source-verified):** `settleLimitOrdersNight` passes raw `quoteCents = marketPrice(...)` to `sellSpotLot` (`market-system.ts:1300-1302,1346-1357`), while `sell_spot` uses `spotQuoteForLot` (grade + standing).
- **Effect:** Same lot settles at different prices by sale path.
- **Fix:** Use `spotQuoteForLot` as the single fill-price authority.
- **Stage docs:** [stage-3-fill-engine.md](stage-3-fill-engine.md), [stage-7-settlement.md](stage-7-settlement.md)

## F-03 — Medium-High — Fallback base prices untagged; provenance unobserved
- **Evidence (source-verified):** no `BASE_PRICES_CENTS`/`code-literal:markets` rows in `PROVISIONAL_REGISTER` or `SOURCE_REGISTER`; `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` self-cites (`markets.ts:358-366`); `marketPriceProvenance` has no caller in `src/` so stored provenance never reaches an agent.
- **Effect:** The documented provenance claim is unbacked and unobservable.
- **Fix:** Register fallback literals; call `marketPriceProvenance` from observation/quote tools and emit `sourceId`/`citation`.
- **Stage docs:** [stage-4-base-prices.md](stage-4-base-prices.md), [stage-5-provenance-registers.md](stage-5-provenance-registers.md)

## F-04 — Medium — No stop orders
- **Evidence (source-verified):** recursive search for stop symbols in `src/` returned no matches; only `kind:'limit_order'` exists.
- **Effect:** The "limit/stop" promise is half-implemented.
- **Fix:** Implement stop semantics with a published trigger rule or drop the claim.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-2-order-placement.md](stage-2-order-placement.md), [stage-3-fill-engine.md](stage-3-fill-engine.md)

## F-05 — Low — Default limit expiry is the current day
- **Evidence (source-verified):** `expiresDay: numberArg(input,'expiresDay', state.clock.day)` (`markets.ts:335`).
- **Effect:** An omitted expiry yields an immediately-due order.
- **Fix:** Default to a published multi-day horizon.
- **Stage doc:** [stage-2-order-placement.md](stage-2-order-placement.md)

## Info (works) — Fill engine, cash posting, live provenance real
- **Evidence (source-verified):** `market-system.ts:1252-1404` fills and posts cash; `scenario.ts:446-464,557` supplies catalog base prices with provenance.
- **Fix:** Preserve while fixing F-01/F-02/F-03.

## Now-fixed / removed since the prior sweep
- **Named "notice-only with no fill engine" seam RESOLVED:** `settleLimitOrdersNight` is wired; `cashEffectCents:0` at placement is correct pre-fill state, not a dead end.
- **Named "base prices hard-coded/untagged" seam substantially RESOLVED:** live runs use catalog bases with `provenance.economics`; residual gaps are fallback registration and observation (F-03).
- **Prior "no parked-order view in Observation" RESOLVED:** `parkedOrders` slice exists; old absence claim removed.

## Recommended fix order
1. F-01 lens proxy → 2. F-02 single fill-price authority → 3. F-03 register + surface provenance → 4. F-04 stop orders → 5. F-05 expiry default.
