# Findings and fixes — honey grade and buyer bands

Evidence tags: S = source-verified, R = runtime-probed (Node native TS), A = committed-artifact.

## Active findings

### F20-01 (Medium) — capacity is an all-or-nothing rejection [S]
`buyerChannelGate` (`apiary-quality.ts:867-897`) computes `saleableLb`, but `registry-livestock-sales.ts:895-907` refuses the whole sale when `quantity > saleableLb`, posting no cash, and `saleableLb` is not published in observation (`observe-views.ts:995-1027`). Fix: settle `Math.min(quantity, saleableLb)`, report the remainder, and publish `buyerBand`/`channelCapacityLb`/`saleableLb` in the credentials slice.

### F20-02 (Medium) — persisted `premiumPct` is advisory at sale [S]
`BuyerStanding.premiumPct` (`apiary-quality.ts:414,495-499`) is never read by a price path; the sale recomputes `buyerStandingPremiumPct(authoritativeBand)` (`registry-livestock-sales.ts:874-876`) and observation likewise (`observe-views.ts:1024-1026`). Fix: read the persisted field with a table fallback, or rename it `derivedPremiumPct` and document it as observational.

### F20-03 (Low) — private helper / stale authority citation [S]
`honeyQualityMultiplier` is private at `registry-livestock-sales.ts:192-210` (live caller `:511`); the canonical product-grade authority is `gradeMultiplier` (`market-sale-paths.ts:316`, table `grade-discounts.ts:21-65`). Fix: correct citations.

### F20-04 (Low) — effective price hidden [S]
`sell_product` reports catalog `priceCentsPerUnit` (`registry-livestock-sales.ts:1218`) plus separate multipliers (`:1238-1246`). Fix: add `effectiveUnitPriceCents`.

## Resolved / verified-live
- **`buyerChannelGate` is live**, not dead — `registry-livestock-sales.ts:877`, gate `apiary-quality.ts:867-897`. [S]
- **State-derived standing authority added** — `derivedApiaryBuyerStanding` (`specialty-contracts.ts:104`, `bees.ts:445`, call `registry-livestock-sales.ts:859`) blocks caller-forged bands. [S]
- **`GRADE_MULTIPLIERS` derives from the canonical table** — `market-sale-paths.ts:305-313`, so grade changes payable cash. Runtime probe: A=1, B=0.9, C=0.72, processing=0.4. [S+R]
- **Standing changes price** — `buyerStandingPriceMultiplier` (`apiary-quality.ts:443,891`); runtime probe preferred=1.06, suspended=0.85. [R]
- **Caller grade/standing inputs rejected** — `registry-livestock-sales.ts:365-380`. [S]

## Evidence boundary
No fresh 365-day `--seed 1` probe; published reference lens uses seed 3 (`deltaCents: 55910, pass: true`). Multipliers were executed via Node native TypeScript.
