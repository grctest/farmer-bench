# Findings and fixes — flower-grade-premium farmer

Re-derived from current source. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed probe explicitly marked unobserved (`bun` absent). Severities: Critical / High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | All four florist grades are absent from `GRADE_DISCOUNTS`; every one takes the 5% default. | 1, 3, 7, 8 |
| F-02 | **Critical** | `gradeMultiplier` returns a neutral 0.95 for an unknown florist grade on product-style paths. | 2, 3, 6 |
| F-03 | High | A caller `grade` alias is neither rejected nor reported as ignored. | 2, 5, 7 |
| F-04 | High | Standing is applied twice to the direct price, so grade/standing attribution is ambiguous. | 4, 8 |
| F-05 | High | No flower lot or florist channel exists, so the grade ladder cannot reach cash at all. | 1, 2, 4, 8 |
| F-06 | Medium | No validation that emitted grades exist in the canonical table; defaulting is silent. | 3, 7 |
| F-07 | Medium | No pre-sale combined grade+standing quote in observation. | 1, 4 |
| F-08 | Medium | `channelPremiumPct` clamps to 0..200, wider than the 0..100 standing band. | 4 |
| F-09 | Info | Runtime probe unavailable (`bun` absent); no result fabricated. | 1–8 |
| F-10 | Medium | Root README profit prose drifts from the committed artifact. | 8 |
| F-11 | Low | No catalog `grading` row for flower grades. | 7 |

## F-01 — Critical — florist grades silently default

- **Evidence:** `GRADE_DISCOUNTS` (`engine/grade-discounts.ts:19-56`) has no `florist_a`, `florist_b`, `florist_c` or `florist_cull` key. `gradeDiscountRate` returns `DEFAULT_GRADE_DISCOUNT = 0.05` (`:64`, forwarded at `market-sale-paths.ts:55,58-60`). `CANONICAL_GRADE_DISCOUNTS` is the same object (`grade-discounts.ts:73-74`), and `GRADE_MULTIPLIERS` derives from it (`market-sale-paths.ts:223-231`), so no parallel table supplies the missing ladder.
- **Effect:** `florist_a` and `florist_cull` pay the same 95% of base; the haircut ladder is cosmetic and a cull lot can collect full value.
- **Fix:** add the four keys with sourced rates (e.g. 0 / 0.08 / 0.18 / 1.0) to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) and register them in `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER`. **Nearest owner:** this table. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-02 — Critical — neutral product multiplier for flower grades

- **Evidence:** `gradeMultiplier` (`market-sale-paths.ts:234-238`) returns `Math.max(0.25, Math.min(1.5, GRADE_MULTIPLIERS[grade] ?? 1 - gradeDiscountRate(grade)))`. With unknown florist grades this is 0.95. The product-sale callers use this helper (see `lat.md/enterprise-economics#Apiary quality` for the honey analogue).
- **Effect:** a flower cull sold through a product-style outlet pays near full price even if the spot path is later gated.
- **Fix:** return 0 for grades in `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) and add `florist_cull` to that set. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-03 — High — caller grade not reported

- **Evidence:** `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) lists price aliases but not `grade`; `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:95-100`) also omits it. `sell_direct` only echoes `ignoredArgs` when a finished price exists (`market-channels.ts:889`), and the ordinary `sell_spot` result does not echo them either (`markets.ts:663` onward).
- **Effect:** a caller `grade: 'florist_a'` cannot change the payable price (grade comes from lot state at `markets.ts:611,632-649`), but the forgery is unnamed — the audit's named-rejection criterion fails.
- **Fix:** add `grade`/`gradeId`/`qualityGrade` to `IGNORED_SALE_PRICE_ARGS` and echo `ignoredArgs` on every sale result with the engine-derived grade. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-04 — High — double standing application

- **Evidence:** standing scales the headline via `directSalePriceCents` (`market-channels.ts:760-764`, `direct-channels.ts:24-44`) and again as `counterpartyScore` in `settledLotPriceCents` (`market-channels.ts:774`, `market-sale-paths.ts:148-162`).
- **Effect:** a grade+standing counterfactual cannot attribute the cash delta to one term.
- **Fix:** keep one authoritative standing term and remove the other, or publish both multipliers in `get_market_channels` (`quotes.ts:299-307`). [[lat.md/community-welfare#Counterparty reputation]]

## F-05 — High — no flower lot or channel

- **Evidence:** keyword sweep finds no `florist|bunch|sunflower_flowers` id in `src/farmbench/**`; `markets.json:4-115` lists five non-flower channels; `crop-completion.ts:1991-2005` grades catalog crops only. `sell_direct` returns `UNKNOWN_CHANNEL` at `market-channels.ts:343-349`.
- **Effect:** the entire grade-to-cash chain is unreachable for this persona.
- **Fix:** add a `sunflower_flowers` crop with a cut/harvest grade path and a florist channel with a bunch unit. [[lat.md/catalog-domains#Products, markets, and finance]]

## F-06 — Medium — silent grade defaulting

- **Evidence:** `gradeDiscountRate` (`market-sale-paths.ts:58-60`) silently accepts any string and returns the 5% default; no invariant cross-checks emitted grades against `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`).
- **Effect:** a future flower grade would default again without any error.
- **Fix:** add a validation in `cat` / catalog check that every grade stamped by `crop-completion.ts:1991-2005` has a table key, and warn through `withFallbackWarnings` (`core/fallback-warnings.ts`).

## F-07 — Medium — no pre-sale combined quote

- **Evidence:** `buildSalesObservationSlices` (`observe-views.ts:584-664`) publishes a spot quote but no direct/standing quote; `get_market_channels` (`quotes.ts:299-307`) publishes the headline and a default-adjusted premium but not a payable grade-adjusted bunch price.
- **Effect:** the agent cannot see whether standing and grade interact as expected before selling.
- **Fix:** add a `quote_direct` read tool using `directSalePriceCents` and `settledLotPriceCents` with the lot's grade.

## F-08 — Medium — premium clamp wider than standing

- **Evidence:** `clampPct` clamps to 0..200 (`direct-channels.ts:15-20`) and `channelPremiumPct` uses it (`:145-147`), while `directPremiumPct` clamps standing to 0..100 (`:28`).
- **Effect:** a catalog headline above 100 could produce a >2× price with no provenance guard.
- **Fix:** narrow `clampPct` to 0..100 for channel premiums or document the intended range.

## F-09 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `package.json` pins `bun@1.3.14`; `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) not executed. No result fabricated.
- **Effect:** source/artifact verification only.
- **Fix:** re-run seeds 1 and 3 on a Bun host and attach grade-specific cash deltas.

## F-10 — Medium — profit prose drift

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −2,103,118 / −2,968,792 / +431,722¢; `docs/reference/scripted-year-baseline.json#attempts` records −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- **Effect:** published baseline cannot be trusted.
- **Fix:** regenerate prose from the artifact. [[lat.md/validity-evidence#Baselines]]

## F-11 — Low — no catalog grading row

- **Evidence:** `catalog/data/realism/grading.json` has no florist grade records; `GRADE_DISCOUNTS` is code-only (`grade-discounts.ts:19-56`).
- **Effect:** no sourced provenance for the four haircuts.
- **Fix:** add catalog rows with provisional/source-register entries. [[lat.md/catalog-domains#Products, markets, and finance]]

## Recommended fix order

1. F-01 + F-02 — florist grades in the canonical table and unsound-set membership.
2. F-05 — flower lot and channel (makes the ladder reachable).
3. F-03 — report ignored caller grades.
4. F-04 — collapse double standing.
5. F-06 — validate emitted grades against the table.
6. F-07 — pre-sale combined quote.
7. F-08 — narrow premium clamp; F-11 — source grades in catalog.
8. F-10 — refresh profit prose; F-09 — re-run probes on Bun.
