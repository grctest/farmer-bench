# Stage 6 — Yield and welfare

The persona's edge is dressed value and welfare premiums reaching the receivable. This is the strongest part of the loop: dressing yields (62% feedlot, 74% swine, 72% broiler), a catalog per-head rate for layers, and a state-derived welfare multiplier are all applied to the posted receivable, and a seed-1 probe measured a 1.034 welfare multiplier on a 776-cent payout. The gap is that the *acceptance helper's* separate welfare/weight multiplier is not the one applied on this path.

## What works

- Dressing yields are applied inline in `send_to_processing`: `graded-carcass × 0.62` for feedlot, `pork × 0.74` for swine, `meat-chicken × 0.72` for broiler, using `avgWeightKg × 2.20462` live-weight pounds and catalog `base_price` (`markets.ts:1481-1516`, payout basis strings at `:1500,1503,1508`); layers use the `spent-hens` per-head rate (`:1509-1511`). [[lat.md/livestock-systems#Movement, processing, and reportables]]
- Welfare is state-derived: `herdWelfare(state, herd).score` (`livestock-welfare.ts:82+`) feeds `welfarePremiumMultiplier` (`livestock-welfare.ts:63-79`, floor constants at `:18-24`), multiplied by a transport factor (`markets.ts:1534-1545`). The result is the `amountCents` of the receivable (`:1543-1545,1564-1574`) and is echoed in tool data as `welfareScore`/`welfareMultiplier` (`:1622-1623`).
- The same helper also prices `sell_product` product sales (`registry-livestock-sales.ts:468-483`), so welfare premiums are not isolated to one tool. [[lat.md/livestock-systems#Welfare and husbandry]]

## What is broken or missing for an AI agent

- **F-01 — two different welfare prices.** The persona's `send_to_processing` uses `welfarePremiumMultiplier × transportMultiplier` (`markets.ts:1541-1545`); the acceptance helper computes its own `priceMultiplier` (welfare premium + weight penalty, `livestock-processing.ts:366-373`) used only by `manage_livestock processor_delivery` (`registry-livestock-depth.ts:497-500`). Grades/welfare therefore reach cash, but the *documented acceptance* price signal does not reach the persona's sale.
- Dressing percentages are hard-coded magic numbers in the tool handler, not catalog- or helper-backed, and there is no `dressing yield` symbol in source to tune or test in isolation (Grep for `dressing`/`dressingYield` finds only the payout-basis strings in `markets.ts`). [[lat.md/catalog-domains#Products, markets, and finance]]
- No grade outcome is surfaced to observation before the sale: `HerdObservation` has no dressed-value or grade field (`observe.ts:270-307`), so the agent cannot see the yield/welfare math until after `send_to_processing` returns.

## How to fix

- Route both processing paths through one quote function that returns dressing yield, weight and welfare inputs and a single `priceMultiplier`; use it in `send_to_processing` so the acceptance signal reaches cash.
- Promote the 62/74/72% yields into a catalog-backed, testable helper and assert the seed-1 layer payout (750 base → 776 with multiplier 1.034) and a feedlot payout in a seeded test.
- Surface `dressedValueCents`, `welfareMultiplier` and `dressingPct` in the herd/processing observation and in the `livestock_processing` opportunity. [[lat.md/tool-domains#Schema fallbacks]]

## Evidence

Source-verified: `markets.ts:1481-1516,1534-1545,1564-1574,1622-1623`; `livestock-welfare.ts:18-24,63-79,82+`; `registry-livestock-sales.ts:468-483`; `livestock-processing.ts:366-373`; `registry-livestock-depth.ts:497-500`; `observe.ts:270-307`. Seed-1 probe: `basePayoutCents 750`, `welfareScore 80`, `welfareMultiplier 1.034`, `payoutCents 776`, scheduled receivable `amountCents 776`. [[lat.md/validity-evidence#Baselines]]
