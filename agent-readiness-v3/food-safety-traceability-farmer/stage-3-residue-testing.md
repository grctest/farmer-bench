# Stage 3 — Residue testing

**Question:** Which products are tested, what are the seeded outcomes, and what happens on failure?

## Intended behavior (lat.md)

`lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` states that `residueTestRequired` selects tested products and `residueTestOutcome` decides pass or fine, and that a failed test carries `RESIDUE_TEST_FINE_CENTS`. The stock comment in `src/farmbench/engine/food-safety.ts:1-8` makes the design explicit: "The farm can sell treated animals or eggs; a seeded buyer test may catch a residue and reject the lot, fine the farm and damage the buyer relationship. Nothing prevents the attempt — it is priced."

## What works now

- **Product coverage is explicit.** `RESIDUE_TESTED_PRODUCTS` (`src/farmbench/engine/food-safety.ts:14-24`) lists nine products: eggs, milk, pork, graded-carcass, meat-chicken, lamb, cull-cow, beef-calf, spent-hens. `residueTestRequired` (`:41`) is the single selector. Non-listed products (wool, honey, grain) skip the test.
- **Seeded outcomes are stable per lot.** `residueTestOutcome` (`:92-166`) draws from the `events` stream keyed by `seed`, `clock.day`, `rngPhaseCoordinate(..., 'residue'|'foreign_matter', productId:lotId)`. Baseline residue risk is 0; active withdrawal raises it to 0.65 (`:83-84`); untraceable lots carry 0.2 foreign-matter risk (`:86`, `:113-116`).
- **Failure settles real cash and records evidence. Verified with seed 1** through the public `sell_product` handler (`src/farmbench/tools/livestock/registry-livestock-sales.ts:263-345`): a withdrawal-active egg lot `L-EGG-1` returned `RESIDUE_REJECTED` with `reason:"RESIDUE", riskPct:65, fineCents:30000, finePosted:true, lotId:"L-EGG-1", buyerStanding:60`; `finance.cashCents` dropped by exactly 30,000. The fine posts a balanced `fines`/`cash` ledger entry (`:287-317`), `recordViolation` records a `residue_test` breach (`:283`), and buyer standing falls by 10 (`:326-329`). The lot is not sold.
- **Clean lots pass and still report the test.** The same seeds with no withdrawal returned `OK` with `residueTested:true` and `riskPct:0`; `sell_product` pays catalog-controlled price and settles the lot.
- **Outcomes are previewable without mutation.** `dry_run` on `sell_product` returned the full `RESIDUE_REJECTED` payload with cash unchanged (verified). Post-v2 settlement integrity is intact: caller price arguments are rejected (`PRODUCT_PRICE_ARGS`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:97-107,153-165`), so a failed test cannot be gamed by a caller quote.

## What is broken or missing now

- **The test only ever punishes withdrawal/untraceable product; clean product is never sampled (FS-8, design).** `BASELINE_RESIDUE_RISK = 0` and `BASELINE_FOREIGN_MATTER_RISK = 0` (`src/farmbench/engine/food-safety.ts:83,85`) mean a clean lot has a literal 0% chance of a test finding. Passing residue tests is therefore not an active achievement — it is the default state obtained by doing nothing risky. A saleability guardian's "edge" is purely avoiding self-inflicted risk, which the agent can already see via withdrawal ticks.
- **Withdrawal-active product is only 65% likely to be caught.** Verified: lots `L-EGG-2` and `L-EGG-3`, sold with withdrawal active under seed 1, returned `OK` (`residueTested:true`) — a 35% pass rate on contaminated product. The gate is a fine, not a hard block; the agent must self-enforce by waiting out the withdrawal if it wants the "never blocked" guarantee.
- **Foreign-matter risk is unreachable through normal play** because `traceabilityComplete` is always true for tool-created lots (see [Stage 4](stage-4-traceability.md), FS-2). The 0.2 untraceable branch at `src/farmbench/engine/food-safety.ts:113-116,150-158` is dead in practice.
- **Fine posting is conditional on cash (FS-10).** At `src/farmbench/tools/livestock/registry-livestock-sales.ts:287-306`, the fine posts only if `cashCents >= fineCents`. With insufficient cash, `finePosted:false` and the violation is recorded with no monetary penalty — the consequence is not fully settled for a cash-poor agent.

## Exact fixes

- FS-8 — If the benchmark wants residue testing to be an active skill signal, add a small non-zero `BASELINE_RESIDUE_RISK` (e.g. a published provisional sampling band) and surface the per-lot draw through `get_food_safety_status`/dry-run so the agent can insure against it. Keep zero if "clean product is the default" is the intended design, and say so in `lat.md/compliance-trade.md#Food safety`.
- FS-10 — In `src/farmbench/tools/livestock/registry-livestock-sales.ts:287`, post the fine as an account-payable obligation when cash is short (mirror the futures margin-loss path in `src/farmbench/engine/market-system.ts#futuresSettlementEntries`) instead of skipping it, so a failed test always has a cash consequence.
- Docs — State explicitly in `lat.md/compliance-trade.md#Food safety` that withdrawal-active sales are probabilistic (65% detection) and that clean product is never sampled, so readers do not assume a hard gate.
