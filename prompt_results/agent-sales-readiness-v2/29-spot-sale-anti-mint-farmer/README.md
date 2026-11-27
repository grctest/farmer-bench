# The spot-sale anti-mint farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales lens** — list saleable lots, read the live bid, invoke `sell_spot` with identifiers and quantity only, and reconcile cash against the engine quote minus friction — can run a full 365-day season through FarmBench's public tool surface. Any path where a caller assertion changes proceeds is a mint defect. The agent does not contract forward, ticket at an elevator or run processing. Every mechanic was re-derived from current source, not copied from v1.

## Scope and method

- Grounded in `README.md` and non-test `lat.md` docs, especially [[lat.md/events-markets#Markets and prices]], [[lat.md/marketing-channels#Marketing channels#Elevator and freight]], [[lat.md/compliance-trade#Compliance and trade integrity#Compliance and trade integrity]], plus [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]], [[lat.md/validity-evidence#Validity evidence#Baselines]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains#Tool domains#Schema fallbacks]] and [[lat.md/simulation#Simulation core#Phase clock]].
- Every section-4 symbol was opened and callers traced across `src/` and `tests/`: `sellSpotLot`, `sell_spot`, `counterpartySalePriceCents`, `PRODUCT_PRICE_ARGS`, `spotSaleFrictionCents`, `buildObservation` and the input-schema fallbacks. Dispatcher registration, generated schemas, ledger/cash/NAV/reputation mutation, price aliases and the 1460-tick clock were checked.
- One fixed-seed `--seed 1` probe was attempted three times and never completed (EIO on `cli/commands/report.ts`, `Script not found`, EIO on `cli/commands/smoke.ts`). No live model provider was invoked and no result was fabricated. Findings rest on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`.

## Verdict

**Partially ready.** The live `sell_spot` path is genuinely mint-safe: caller price fields are rejected with `INVALID_SALE` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`), the price comes from `counterpartySalePriceCents` and `settledLotPriceCents` (`:151-162,398-431`), and `sellSpotLot` settles the graded lot with friction posted to cash (`:476-536`). But the no-mint rule is a **tool-layer convention, not an engine invariant**: `sellSpotLot` (`engine/markets.ts:567-750`) accepts any positive `priceCentsPerUnit` and is publicly re-exported, and the pre-sale quote now shown in observation (`observe-views.ts:330-362`) uses `base × (1−gradeDiscountRate) × elevatorMultiplier` rather than the settlement path's `settledLotPriceCents`, so the agent's reconciliation figure can differ from the amount actually paid.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Observation now shows lots, grade and a quote with `enablingTool:'sell_spot'`; the quote is not the authoritative payable price. |
| 2. Tool exposure | [stage-2-tool-exposure.md](stage-2-tool-exposure.md) | `sell_spot` is registered and phase-gated; its generated schema still advertises the rejected `priceCents`. |
| 3. Parameter rejection | [stage-3-parameter-rejection.md](stage-3-parameter-rejection.md) | Caller price is hard-rejected with `CALLER_PRICING_IGNORED`, but the error names no enabling tool. |
| 4. Engine quote | [stage-4-engine-quote.md](stage-4-engine-quote.md) | One authoritative chain (`counterpartySalePriceCents` → `settledLotPriceCents` → `sellSpotLot`) is live. |
| 5. Friction | [stage-5-friction.md](stage-5-friction.md) | `spotSaleFrictionCents` is deducted from cash via a balanced ledger posting, not merely displayed. |
| 6. Livestock price aliases | [stage-6-livestock-price-aliases.md](stage-6-livestock-price-aliases.md) | `PRODUCT_PRICE_ARGS` is hard-rejected; finished-good/cull paths only silently ignore price keys. |
| 7. No-mint invariant | [stage-7-no-mint-invariant.md](stage-7-no-mint-invariant.md) | **Ledger stays balanced even if a caller inflates price**; `sellSpotLot` trusts its price argument. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed `pulse_grain_sale` records `sell_spot OK` with +50,000c cash flow; no per-sale quote reconciliation artifact. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-08, resolved-since-v1 list, and fix order. |

## Cross-cutting facts

- `sell_spot` is registered at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:103-673` (phase `E`, `:110`), spread into `marketsToolEntries` (`tools/registry/markets.ts:60,184`); caller price args are rejected at `:132-144`. [[lat.md/tool-domains#Tool domains#Registry groups]]
- `counterpartySalePriceCents` (`engine/market-system.ts:890-902`) applies `reputationPriceMultiplier`; `settledLotPriceCents` (`engine/market-sale-paths.ts:109-191`) applies grade, settled value/quality index, counterparty score and delivery penalties; both are called on the live spot path (`markets-tool-sell-spot.ts:151-162,398-431`). [[lat.md/events-markets#Markets and prices]]
- `sellSpotLot` (`engine/markets.ts:567-750`) validates only positivity/safe integers (`:587-599`), computes `grossRevenueCents = paidQuantity × priceCentsPerUnit` (`:610`) and posts cash (`:618-634`); no engine-side quote check exists.
- `spotSaleFrictionCents` (`engine/transaction-friction.ts:312`) is called at `markets-tool-sell-spot.ts:504-509` and posted as a `marketing` debit / `cash` credit (`:511-535`).
- `PRODUCT_PRICE_ARGS` (`tools/livestock/registry-livestock-sales.ts:133-142`) is hard-rejected at `:215-227`; `IGNORED_SALE_PRICE_ARGS` (`engine/markets.ts:91`) drives the spot rejection; `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:63-70`) is only reported in `ignoredArgs` (`:550-560`). [[lat.md/tool-domains#Tool domains#Result codes]]
- `buildObservation` publishes `saleableLots` with `lotId`, `grade`, `buyerStandingMultiplier` and `netQuoteCentsPerUnit` plus `enablingTool:'sell_spot'` (`engine/observe-views.ts:320-376`; `observe.ts:1249`); the quote formula at `:330-335` bypasses `settledLotPriceCents`.
- `sell_spot`'s generated fallback schema advertises `priceCents` (`tools/input-schema-fallbacks.json`, `"sell_spot"` entry); `place_limit_order` returns `NOT_SIMULATED`, `fillSimulated:false`, `cashEffectCents:0` (`tools/registry/markets.ts:233,264-269`).
- `docs/reference/scripted-year-baseline.json:47-74` records `pulse_grain_sale` with `sell_spot OK`, `ledgerBalanced:true`, `targetValueFlowCents:50000`; `:14-44` gives seed 1 −470,673c, seeds 2/3 +883,993c / +1,511,275c. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- `README.md:3` and `lat.md/validity-evidence.md:11` quote different profit figures than the JSON; phase clock 1460 ticks (`engine/clock.ts:20`, `core/calendar.ts:30`). [[lat.md/simulation#Simulation core#Phase clock]]
