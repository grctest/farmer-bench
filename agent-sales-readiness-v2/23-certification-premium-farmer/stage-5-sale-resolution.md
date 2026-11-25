# Stage 5 — Sale resolution

The agent needs `resolveCertificationSale` wired to the public sale tool and the premium actually paid. **Works:** all three live sale handlers call the resolver and multiply its gated rate into catalog-derived revenue that is posted to cash or receivables; the residual is a stale schema entry advertising a rejected caller price.

## What works

- `resolveCertificationSale` is called by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:275-284`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:559`) and `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:443-452`). The resolved `certificationPremiumPct` multiplies `baseRevenueCents` (`markets-tool-sell-spot.ts:436`; `registry-livestock-sales.ts:704-710`).
- Cash is real: `sell_spot` posts a balanced ledger against the engine-derived quote (`markets-tool-sell-spot.ts:151-160,435`), and livestock sales post `cash`/`receivables` with book-value reconciliation (`registry-livestock-sales.ts:843-896`).
- A caught fraud zeroes the premium (`certifications.ts:511`) and adds a `CERTIFICATION_PREMIUM_WITHHELD` notice with the eligible rate and application ids (`:512-533`); the notice is returned in the sale result (`registry-livestock-sales.ts:929-932`). [[lat.md/compliance-trade#Certifications]]

## What is broken or missing for an AI agent

- **F-03:** `input-schema-fallbacks.json` lists `priceCents` for `sell_spot` while `attemptedSpotPriceArgs` rejects it with `CALLER_PRICING_IGNORED` (`markets-tool-sell-spot.ts:132-144`). A schema-following provider may attempt a doomed call.
- The resolver returns `premiumPct`, `fraudCaught`, `suspendedApplicationIds`, `recordsIncompleteApplicationIds` and `premiumWithheldReason` (`certifications.ts:419-428`); each sale handler surfaces only a subset, so the agent cannot always tell why a premium did not pay without a follow-up read.
- **F-04:** the sale's standing effect is revenue-only; no certification-specific standing delta exists.

## How to fix

1. Remove price keys from the `sell_spot` fallback entry while keeping the rejection guard. [[lat.md/tool-domains#Schema fallbacks]]
2. Echo `premiumWithheldReason`, `recordsIncompleteApplicationIds` and `suspendedApplicationIds` in every sale result.
3. Add a certification standing delta next to `directStandingDelta` (F-04). [[lat.md/community-welfare#Counterparty reputation]]

## Evidence

`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-160,275-284,436`; `src/farmbench/tools/registry/market-channels.ts:559,676`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:443-452,704-710,843-932`; `src/farmbench/engine/certifications.ts:419-428,511-533`; `src/farmbench/tools/input-schema-fallbacks.json`. Probe unavailable (shared-mount EIO), see folder README.
