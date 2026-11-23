# Findings and fixes — spot-sale anti-mint farmer

Severity-ranked findings from a source-verified audit of the caller-safe spot-sale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, generated schemas, work-order-free settlement, ledger/NAV/buyer-standing effects and simulation price stepping were checked directly. One fixed-seed probe was attempted and its real outcome is recorded rather than assumed. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Verified anti-mint settlement chain: caller price rejected, engine/grade quote paid, real cash/friction/standing/NAV mutation. | 3–5, 7–8 |
| F-02 | Medium | Generated `sell_spot` schema advertises `priceCents`; handler rejects it but the error names no enabling tool. | 2–3 |
| F-03 | Medium-High | No read tool returns the authoritative payable quote; raw market and noisy ±2% bid differ from the reputation/grade-adjusted price. | 1, 4, 8 |
| F-04 | Medium | `buildObservation` has no saleable-lot/grade/bid view and `PROFIT_OPPORTUNITIES` has no `sell_spot` entry. | 1 |
| F-05 | Medium | `sellSpotLot` accepts any positive caller price; anti-mint is a convention across its eight callers, not an engine invariant. | 7 |
| F-06 | Low | `place_limit_order` stores a caller `priceCents` as a notice amount (`fillSimulated:false`, `cashEffectCents:0`). | 2, 8 |
| F-07 | Low | Caller price aliases are rejected in product sales but only silently ignored in finished-good/cull paths. | 6 |
| F-08 | Info | Fixed-seed probe executed (no-op driver, 1460 steps) but did not exercise `sell_spot`; anticipated EIO limitation did not reproduce. | 2, 8 |

---

## F-01 — Info (works) — verified anti-mint settlement chain

- **Evidence:** `sell_spot` rejects `priceCents` at `src/farmbench/tools/registry/markets.ts:185-194`; computes the price from `counterpartySalePriceCents` (`src/farmbench/engine/market-system.ts:814-832`) and `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-192`) at `markets.ts:200-210,440-480`; settles the exact lot via `sellSpotLot` (`src/farmbench/engine/markets.ts:376-502`) at `markets.ts:515-538`; posts friction to cash at `:544-578`; moves reputation at `:539` and delivery standing at `:632-653`; and the result reports grade/friction/net at `:654-703`. `assertLedger` enforces ledger-cash equality every tick (`src/farmbench/engine/state/invariants.ts:696-701`), and `computeNav` folds cash (`src/farmbench/engine/scoring.ts:372,476-482`). [[lat.md/events-markets#Markets and prices]] [[lat.md/finance#Ledger]]
- **Effect:** An agent invoking `sell_spot` with identifiers and quantity only gets a real, balanced cash settlement; caller price cannot change proceeds on this path. This is the passing core of the audit, not a defect.
- **Fix:** None required. Preserve these callers and add the regression tests in F-05 so the property cannot regress silently.

## F-02 — Medium — generated schema advertises the rejected price field

- **Evidence:** `priceCents` is in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:251,329`) merged into every generated schema by `fallbackArgKeysFor` (`:375-383`); `sell_spot` has no hand-written schema, so `fallbackInputSchema` publishes it (`src/farmbench/tools/registry.ts:234-247,371-392`). The handler rejects it with `INVALID_SALE` (`markets.ts:185-194`) whose `data` has `field`/`reason` but no `enablingTool`, unlike `ELEVATOR_REJECTED` (`markets.ts:361-374`). Dispatch validation is open for this tool (`registry.ts:214-231,385-392`).
- **Effect:** An agent following the advertised schema can send `priceCents` and be rejected with no machine-readable next step; other price aliases are silently ignored. Proceeds stay safe, but the tool surface contradicts the handler.
- **Fix:** Remove `priceCents` from `sell_spot`'s fallback entry (or add a per-tool denylist in `input-schema-fallbacks.ts:375-383`); add `enablingTool: 'get_market_offers'`/`'manage_markets'` and `acceptedArgs` to the `INVALID_SALE` data at `markets.ts:185-194`; reject all `PRODUCT_PRICE_ARGS` aliases with one shared set. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/error-model#Error model]]

## F-03 — Medium-High — authoritative payable quote is not exposed before sale

- **Evidence:** `get_market_prices` returns raw `MarketState` (`src/farmbench/tools/registry/observe.ts:743-753`), `get_market_offers` uses `marketPrice` (`observe.ts:1339-1356`), `manage_markets action=bid` returns noisy ±2% `cashBidCents` (`src/farmbench/engine/market-rhythm.ts:131-147`), and `get_market_standing` exposes delivery standing only (`src/farmbench/tools/registry/market-channels.ts:184-203`). The payable quote is `counterpartySalePriceCents` × reputation (`market-system.ts:814-832`, `reputation.ts:60-64`) graded by `settledLotPriceCents`, and is only echoed *after* settlement as `priceCentsPerUnit`/`effectivePriceCentsPerUnit` (`markets.ts:658-659`).
- **Effect:** The agent cannot prove "cash rose by exactly the engine quote minus friction" from a pre-sale read; bids drift up to ±2% from noise and up to ±5% from reputation, so reconciliation depends on the post-sale echo. [[lat.md/events-markets#Market report rhythm]]
- **Fix:** Add a read-only `get_spot_quote(lotId)` that runs the identical `counterpartySalePriceCents` → `settledLotPriceCents` chain and returns quote, graded floor, reputation score and premium; expose the multiplier in `get_market_offers`.

## F-04 — Medium — observation has no saleable-lot view or spot-sale opportunity

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:667-707,1208-1234`) has no inventory/grade/price lines; opportunities come from `visibleProfitOpportunities` (`:1120,1215-1222`; `src/farmbench/engine/profit-opportunities.ts:526-540`) whose table includes `sell_direct` (`:38`), `settle_specialty_contract` (`:44`) and `sign_marketing_contract` (`:266-268`) but no `sell_spot`; the slice caps at eight (`observe.ts:45`).
- **Effect:** The primary observation gives no hint that a graded lot is saleable or that `sell_spot` is the intended, caller-safe action; the agent must discover three separate read tools and the phase gate on its own.
- **Fix:** Add `saleableLots` with `lotId`/`grade`/`spotQuoteCents` to `Observation` and a `sell_spot` opportunity with `enablingTool: 'sell_spot'` and an evening-phase prerequisite. [[lat.md/tool-catalog#Observation and memory]] [[lat.md/agent-readiness]]

## F-05 — Medium — `sellSpotLot` is a price-trusting engine primitive

- **Evidence:** `sellSpotLot` accepts `priceCentsPerUnit` and only validates it as a positive safe integer (`src/farmbench/engine/markets.ts:376-396,504-512`); `grossRevenueCents = paidQuantity × price` (`:419`) goes straight to cash (`:427-431,485-501`). Live callers: `markets.ts:126,529,1005`, `logistics.ts:858`, `market-channels.ts:549`, `advanced-systems.ts:529`, `perennial-blocks.ts:485`, `marketing-contracts.ts:788`; plus public re-exports `public/engine.ts:814-815`, `public/engine-markets.ts:62-63`. Each caller happens to derive a state price, but nothing in the engine enforces it.
- **Effect:** Any new or careless caller can inflate revenue while reducing only book-value inventory; the ledger stays balanced and cash equals ledger, so neither `assertLedger` nor NAV detects the mint.
- **Fix:** Compute or validate the price inside `sellSpotLot` from a declared state-derived price source; narrow the public re-export; add an adversarial seeded test that attempts an inflated price through every caller. [[lat.md/validity#Exploits, metamorphic, and counterfactual]] [[lat.md/invariants]]

## F-06 — Low — notice-only limit order stores a caller price

- **Evidence:** `place_limit_order` (`src/farmbench/tools/registry/markets.ts:763-787`) writes `amountCents: numberArg(input,'priceCents',0)` onto a `scheduled` notice and returns `fillSimulated:false`, `cashEffectCents:0`; its description explicitly says no intraday path is modeled and fills are not simulated.
- **Effect:** No cash or inventory moves, so no mint, but a caller-controlled price is persisted as a notice that a naive agent could mistake for a resting sale; it is the only sale-adjacent tool that honours a caller price field at all.
- **Fix:** Rename the field to `limitPriceCents`, label it advisory in the result, and surface it only through `get_notices`, or reject price entirely and store the engine reference quote. [[lat.md/events-markets#Contracts and futures]]

## F-07 — Low — inconsistent price-alias rejection across sale tools

- **Evidence:** `PRODUCT_PRICE_ARGS` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:100-110`) is rejected by its sole caller at `:147-168`; `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:80-88`) is silently ignored with an `ignoredArgs` list at `markets.ts:1048-1077`; cull stock likewise ignores `priceCentsPerHead`/`priceCentsPerKg` (`registry-livestock.ts:1189-1202,1414-1416`). The `sell_product` fallback schema exposes no price key, so the denylist is defensive rather than primary.
- **Effect:** All paths are mint-safe, but agents receive inconsistent signals (hard rejection vs silent ignore), which makes it harder to learn the "never send a price" rule.
- **Fix:** Unify on one denylist and rejection envelope across `sell_spot`, `sell_product`, `sellLivestockProduct` and `sellLivestock`, and apply it as a schema post-processor. [[lat.md/tool-domains#Result codes]]

## F-08 — Info — fixed-seed probe ran but did not exercise `sell_spot`

- **Evidence:** `bun run farmbench run --seed 1` completed: `{"steps":1460,"finalHash":"21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015","navCents":20052656}`, tool `noop_loop`, exit 0. The brief's anticipated `EIO reading .../src/farmbench/core/rng.ts` did not occur. The no-op driver performs no sale; the scripted driver's `sell_spot` call is source-verified at `src/farmbench/runner/scripted.ts:604-609` and its aggregate outcome is in `docs/reference/scripted-year-baseline.json:14-45`.
- **Effect:** Dispatcher and 1460-tick clock plumbing are confirmed at runtime, but no live `sell_spot` result envelope, friction figure or cash delta was observed under the one-probe limit. This is an evidence-scope note, not a code defect; the EIO limitation was **not** reproduced here.
- **Fix:** When runtime permits, run `bun run farmbench run --driver scripted_farm_year --seed 1` and capture the `sell_spot` result plus per-sale cash/NAV deltas; publish alongside the committed baseline. [[lat.md/validity-evidence#Baselines]] [[lat.md/simulation#Phase clock]]

## Recommended fix order

1. **F-05** — make `sellSpotLot` engine-enforce the quote so no caller (public API included) can mint; add the adversarial multi-caller test.
2. **F-03, F-04** — expose the authoritative pre-sale quote, lot/grade view and `sell_spot` opportunity so the agent can actually reconcile cash against the engine quote.
3. **F-02** — stop advertising `priceCents` on `sell_spot` and add an `enablingTool` to the rejection, so schema-conformant agents are not rejected without guidance.
4. **F-07, F-06** — unify caller-price rejection/ignoring across sale tools and label the notice-only limit order so the "never send a price" rule is consistent.
5. **F-08** — capture a scripted-driver seed-1 sale probe and publish per-sale settlement fields as fresh evidence; keep F-01's passing chain protected by regression tests.
