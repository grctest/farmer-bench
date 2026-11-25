# Findings and fixes — spot-sale anti-mint farmer

Source-verified re-audit of the caller-safe spot-sale lens against the current tree. Every section-4 symbol was opened and its callers traced across `src/` and `tests/`; dispatcher registration, generated schemas, work-order-free settlement, ledger/NAV/reputation effects and price stepping were checked. The fixed-seed probe could not run (three attempts: EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`); no live model provider was used and no result was fabricated. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Verified mint-safe `sell_spot` chain: caller price rejected, engine/grade quote paid, cash/friction/reputation/NAV mutated. | 3–5, 7–8 |
| F-02 | Medium | Generated `sell_spot` schema advertises `priceCents`; rejection names no enabling tool. | 2–3 |
| F-03 | Medium-High | No authoritative pre-sale quote tool; observation's `netQuoteCentsPerUnit` uses a different formula from settlement. | 1, 4, 8 |
| F-04 | Medium | `sellSpotLot` is a price-trusting public engine primitive; no-mint is a tool-layer convention, not an engine invariant. | 4, 5, 7 |
| F-05 | Low | Notice-only `place_limit_order` stores a caller price with `cashEffectCents:0` (`NOT_SIMULATED`). | 5, 8 |
| F-06 | Low | Price aliases hard-rejected for livestock/spot but only silently ignored for finished goods and culls. | 6 |
| F-07 | Info/Low (probe) | Fixed-seed probe unreproducible; no runtime `sell_spot` envelope observed. | 2, 8 |
| F-08 | Low | Profit prose disagrees with the committed baseline JSON. | 8 |

---

## F-01 — Info (verified working, no fix required)

- `sell_spot` rejects caller prices before state change (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`), quotes from `counterpartySalePriceCents` (`engine/market-system.ts:890-902`) and `settledLotPriceCents` (`engine/market-sale-paths.ts:109-191`) at `:151-162,398-431`, settles the graded lot via `sellSpotLot` at `:476-496`, posts friction to cash at `:504-536`, moves reputation at `:497-501` and reports grade/friction/net at `:616-637`. `assertLedger` enforces ledger-cash equality and `computeNav` folds cash (`scoring.ts:371-546`). [[lat.md/events-markets#Markets and prices]]
- **Effect:** an agent invoking `sell_spot` with identifiers and quantity only gets a real, balanced cash settlement; caller price cannot change proceeds on this path. **Fix:** none; protect with regression tests (F-04).

## F-02 — Medium — generated schema advertises the rejected price field

- **Evidence:** `priceCents` appears in `sell_spot`'s entry in `src/farmbench/tools/input-schema-fallbacks.json`; `sell_spot` has no hand-written closed schema, so `fallbackInputSchema` publishes it ([[lat.md/tool-domains#Tool domains#Schema fallbacks]]). The handler rejects it with `INVALID_SALE` whose `data` has `rejectionCode:'CALLER_PRICING_IGNORED'`, `ignoredArgs`, `field`, `reason` but no `enablingTool` (`markets-tool-sell-spot.ts:132-144`).
- **Effect:** a schema-conformant agent can send `priceCents`, be rejected, and receive no machine-readable next step.
- **Fix:** remove price keys from `sell_spot`'s fallback entry (or add a per-tool denylist in `input-schema-fallbacks.ts`) and add `enablingTool:'get_spot_quote'` plus `acceptedArgs` to the rejection.

## F-03 — Medium-High — authoritative payable quote is not exposed pre-sale

- **Evidence:** observation's `netQuoteCentsPerUnit = basePriceCentsPerUnit × (1 − gradeDiscountRate) × elevatorMultiplier` (`observe-views.ts:327-335`), while the payable price is `settledLotPriceCents(...)` with lot `valueCents`, `valueCentsPerUnit`, `settledValueFactor`, `qualityIndex`, grade, reputation and delivery penalties (`markets-tool-sell-spot.ts:398-431`). No `get_spot_quote` tool exists; the authoritative price is echoed only after settlement at `:616-617`.
- **Effect:** the agent cannot prove "cash rose by exactly the engine quote minus friction" from a pre-sale read; the displayed quote can disagree with the posted amount.
- **Fix:** extract a shared `spotQuoteForLot(state, lotId)` used by `sell_spot`, a new `get_spot_quote` tool and the observation slice.

## F-04 — Medium — `sellSpotLot` trusts any positive caller price

- **Evidence:** `sellSpotLot` (`engine/markets.ts:567-750`) validates only positivity/safe integers (`:587-613`); `grossRevenueCents = paidQuantity × priceCentsPerUnit` (`:610`) goes straight to cash (`:618-634`). It is publicly re-exported (`src/farmbench/public/engine.ts`, `public/engine-markets.ts`). All in-repo callers derive a price, but nothing enforces it. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- **Effect:** any new or careless caller can inflate revenue while reducing only book-value inventory; the ledger stays balanced, so `assertLedger` and NAV do not detect the mint.
- **Fix:** compute/validate the price inside `sellSpotLot` from a state-derived source, narrow the re-export, and add an adversarial multi-caller seeded test.

## F-05 — Low — notice-only limit order stores a caller price

- **Evidence:** `place_limit_order` (`tools/registry/markets.ts:233,264-269`) returns `NOT_SIMULATED`, `fillSimulated:false`, `cashEffectCents:0` and writes `amountCents` from the caller `priceCents`; `docs/reference/scripted-year-baseline.json:75-93` confirms `NOT_SIMULATED` and zero cash flow.
- **Effect:** no cash or inventory moves, so no mint, but a caller-controlled price is persisted as a notice that a naive agent could mistake for a resting sale.
- **Fix:** rename the field `limitPriceCents`, label it advisory in the result, or store the engine reference quote.

## F-06 — Low — inconsistent price-alias rejection across sale tools

- **Evidence:** `PRODUCT_PRICE_ARGS` is hard-rejected (`registry-livestock-sales.ts:133-142,215-227`) and `sell_spot` hard-rejects price args (`markets-tool-sell-spot.ts:132-144`), but `FINISHED_GOOD_PRICE_ARGS` is only silently ignored with an `ignoredArgs` list (`tools/registry/markets.ts:63-70,550-560`), and cull stock likewise ignores its price keys. [[lat.md/tool-domains#Tool domains#Result codes]]
- **Effect:** all paths are mint-safe, but inconsistent signals make the "never send a price" rule harder for an agent to learn.
- **Fix:** unify on one denylist and rejection envelope applied as a schema post-processor.

## F-07 — Info/Low — fixed-seed probe unavailable

- **Evidence:** `bun run farmbench run --seed 1` → `EIO reading ".../cli/commands/report.ts"`; retry → `Script not found "farmbench"`; direct CLI → `EIO reading ".../cli/commands/smoke.ts"`. No result was fabricated; no live model provider was invoked.
- **Effect:** no live `sell_spot` result envelope, friction figure or cash delta was observed here. This is an evidence-scope note, not a code defect claim. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** capture a scripted-driver seed-1 sale probe once the mount is stable and publish per-sale settlement fields.

## F-08 — Low — profitability prose disagrees with the committed JSON

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −478,835 / +945,707 / +1,469,650c; `docs/reference/scripted-year-baseline.json:14-44` records −470,673 / +883,993 / +1,511,275c.
- **Effect:** an agent sizing the value of spot sales from prose sees different economics than the artifact supports.
- **Fix:** regenerate the prose from the JSON and enforce agreement in `reference:check`.

## Resolved since v1

- v1's "no saleable-lot view" is fixed: `buildObservation` now publishes `saleableLots` with grade, quote and `enablingTool:'sell_spot'` (`src/farmbench/engine/observe-views.ts:320-376`; `src/farmbench/engine/observe.ts:1249`).
- The price-rejection site moved into a dedicated registry module and now returns a machine-readable `rejectionCode:'CALLER_PRICING_IGNORED'` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`), strengthening v1's already-passing check.
- The committed baseline now labels the limit order `NOT_SIMULATED` with zero cash flow (`docs/reference/scripted-year-baseline.json:75-93`), making v1's notice-only finding explicit rather than inferred.
- v1's "all seeds unprofitable" baseline claim is gone: seed 1 is unprofitable and seeds 2–3 profitable (`docs/reference/scripted-year-baseline.json:14-44`), though prose still drifts (F-08).

## Recommended fix order

1. **F-04** — make `sellSpotLot` engine-enforce the quote so no public caller can mint; add the adversarial multi-caller test.
2. **F-03** — extract and expose the authoritative pre-sale quote through a read tool and the observation slice.
3. **F-02** — stop advertising `priceCents` on `sell_spot` and add an `enablingTool` to its rejection.
4. **F-05, F-06** — label the notice-only limit order and unify caller-price rejection across sale tools.
5. **F-07, F-08** — capture a seeded sale probe and re-sync the baseline prose; keep F-01's passing chain protected by regression tests.
