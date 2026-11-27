# Findings and fixes — Limit-order-price-provenance farmer

Re-derived from current source. Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.

Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | Published lens never places or fills a limit order | 8 |
| F-02 | Medium-High | Fill price bypasses the grade-adjusted authoritative quote | 3,7 |
| F-03 | Medium-High | Fallback base prices untagged in both registers | 4,5 |
| F-04 | Medium | No stop orders anywhere | 1,2,3 |
| F-05 | Low | Default limit expiry is the current day | 2 |
| F-06 | Info (works) | Fill engine, cash posting and live catalog base-price provenance are real | 3-7 |

---

## F-01 — High — Published lens never places or fills a limit order

- **Evidence:** `marketLens` sets spot 530/300 with `sell_spot`; artifact +16,949c pass true, no proxy flag.
- **Effect:** A notice-only fill engine would pass the gate.
- **Fix:** Add limit-led paired counterfactual; flag proxy lanes.
- **Stage docs:** [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)

## F-02 — Medium-High — Fill price bypasses the grade-adjusted authoritative quote

- **Evidence:** `settleLimitOrdersNight` passes raw `quoteCents = marketPrice(...)` to `sellSpotLot` (`market-system.ts:1300-1302,1346-1357`), while `sell_spot` uses `spotQuoteForLot` (`markets.ts:721-791`).
- **Effect:** Same lot can settle at different prices by sale path.
- **Fix:** Use `spotQuoteForLot` as the fill-price authority.
- **Stage docs:** [stage-3-fill-engine.md](stage-3-fill-engine.md), [stage-7-settlement.md](stage-7-settlement.md)

## F-03 — Medium-High — Fallback base prices untagged in both registers

- **Evidence:** No `BASE_PRICES_CENTS`/`code-literal:markets` rows in `PROVISIONAL_REGISTER` or `SOURCE_REGISTER`; fallback self-citation at `markets.ts:358-366`.
- **Effect:** A documented provenance claim is unbacked for fallback paths.
- **Fix:** Register the literals or remove fallback paths.
- **Stage docs:** [stage-4-base-prices.md](stage-4-base-prices.md), [stage-5-provenance-registers.md](stage-5-provenance-registers.md)

## F-04 — Medium — No stop orders anywhere

- **Evidence:** Recursive search for stop_order/stopOrder/stopLoss in `src/` returned no matches; only `kind:"limit_order"` exists.
- **Effect:** The "limit/stop" promise is half-implemented.
- **Fix:** Implement stop semantics with a published trigger rule or drop the claim.
- **Stage docs:** [stage-1-orientation.md](stage-1-orientation.md), [stage-2-order-placement.md](stage-2-order-placement.md), [stage-3-fill-engine.md](stage-3-fill-engine.md)

## F-05 — Low — Default limit expiry is the current day

- **Evidence:** `expiresDay: numberArg(input,"expiresDay", state.clock.day)` (`tools/registry/markets.ts:335`).
- **Effect:** An omitted expiry yields an immediately-due order.
- **Fix:** Default to a published multi-day horizon.
- **Stage docs:** [stage-2-order-placement.md](stage-2-order-placement.md)

## F-06 — Info (works) — Fill engine, cash posting and live catalog base-price provenance are real

- **Evidence:** `market-system.ts:1252-1404` fills and posts cash; `scenario.ts:446-464,557` supplies catalog bases with provenance.
- **Effect:** Both named dead-surface seams are disproven.
- **Fix:** Preserve while fixing F-01/F-02/F-03.
- **Stage docs:** [stage-3-fill-engine.md](stage-3-fill-engine.md), [stage-4-base-prices.md](stage-4-base-prices.md), [stage-5-provenance-registers.md](stage-5-provenance-registers.md), [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md), [stage-7-settlement.md](stage-7-settlement.md)

## Recommended fix order

1. **F-01** — Published lens never places or fills a limit order.
2. **F-02** — Fill price bypasses the grade-adjusted authoritative quote.
3. **F-03** — Fallback base prices untagged in both registers.
4. **F-04** — No stop orders anywhere.
5. **F-05** — Default limit expiry is the current day.

## Stale or absent symbols recorded

- F-01: Published lens never places or fills a limit order
- F-03: Fallback base prices untagged in both registers
- F-04: No stop orders anywhere
