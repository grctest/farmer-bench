# Stage 6 — Rejection and risk

The agent needs a fixed-seed comparison showing that a fully traced lot is accepted where an untraced lot is rejected, with different realized cash. The **mechanism** is real (20% vs 0% foreign-matter rejection, fine, standing hit), but the prescribed `--seed 1` comparison could **not** be executed here: the dispatcher probe failed before any sale. No traced-vs-untraced cash delta is asserted.

## What works

- Rejection risk is lineage-dependent by construction: `residueTestOutcome` (`src/farmbench/engine/food-safety.ts:98-172`) sets foreign-matter risk to `0.2` for `traceable === false` and `0` otherwise (`:92,119-122`), then takes seeded draws keyed by `productId:lotId` (`:123-146`). A traced lot cannot fail the foreign-matter branch; an untraced lot can.
- A failed test produces multiple real state effects: `recordViolation(state, {kind:'residue_test'})`, an optional balanced 30,000c fine posting to `fines`/`cash`, cash refreshed from the ledger, `livestock_buyer` standing reduced by 10, and `RESIDUE_REJECTED` receipt data with `reason`, `riskPct`, `fineCents`, `finePosted` and `lotId` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:282-347`). [[lat.md/compliance-trade#Compliance and trade integrity#Food safety]]
- Caller-supplied prices cannot mask the outcome: `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:100-110`) triggers `INVALID_SALE` for `price`/`priceCents`/`unitPriceCents`/etc. (`:156-168`); `sell_spot` rejects `priceCents` (`src/farmbench/tools/registry/markets.ts:185-193`); processed-good price keys are reported in `ignoredArgs` (`:1063-1075`). [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]
- Withdrawal risk is independent and much larger (65%, `food-safety.ts:90,116-118`); `matchingWithdrawalActive` is evaluated from real herd treatment records (`registry-livestock-sales.ts:275-279`; `food-safety.ts:62-74`).

## What is broken or missing for an AI agent

- **Probe unavailable.** One fixed-seed attempt — `node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` — printed `{"message":"run started","tool":"scripted_farm_year"}` then failed with `Canonical JSON does not allow values of type undefined` and exit 1. The brief also anticipates `EIO` reading `src/farmbench/core/rng.ts` on this mount. No seed-1 traced/untraced comparison was observed; any specific cash figure would be fabricated.
- **RNG is keyed by lot id, so the comparison is not a clean counterfactual.** `uniform(seed,'events',clock.day, rngPhaseCoordinate(..., 'foreign_matter', \`${productId}:${lotId}\`), 0)` (`food-safety.ts:135-146`) means two different lots draw different uniforms; a "traced" vs "untraced" pair cannot be compared on an identical draw unless the lot id is held constant while only the `traceable` flag changes. No such probe exists in the tree.
- **Traceability never changes the successful price.** `productQualityMultiplier` is grade/honey/shell-based (`registry-livestock-sales.ts:224-254`); `revenueCents` uses the catalog price and that multiplier (`:643-695`). Even if a traced lot avoids the 20% rejection branch, the accepted price is identical to an untraced lot's accepted price — the only cash difference is avoiding a fine and a rejected sale.
- **No comparison harness.** No driver or scenario in `src/farmbench/runner/scripted.ts` records a chain audit or deliberately sells an untraceable livestock lot; the committed baseline is a crop-only year (`docs/reference/scripted-year-baseline.json:4,22`). The V-gates' exploit/counterfactual machinery (`src/farmbench/validity/counterfactual.ts#compareArchivedOutcomes`, [[lat.md/validity#Exploits, metamorphic, and counterfactual]]) has no traceability case.
- **Standing effect may not feed back.** The rejection writes `counterpartyStanding['livestock_buyer'] - 10` (`registry-livestock-sales.ts:329-333`), while successful sales use `reputation.ts#recordSaleReputation` on the `processor` counterparty (`:673-685`). Whether the standing loss changes a later quote depends on which buyer key a later channel reads (`src/farmbench/tools/registry/market-channels.ts:109-152`), and no test traces it.

## How to fix

1. Add a `traceability_rejection` fixed-seed driver that holds `productId`, `lotId`, `clock` and withdrawal constant and varies only the lot's origin field, asserting a `RESIDUE_REJECTED` vs `OK` divergence and recording cash/fine/standing in the artifact.
2. Publish the traced/untraced profit delta in `docs/reference/scripted-year-baseline.json` and add a counterfactual label via `labelCounterfactualExperiment` (`src/farmbench/validity/counterfactual.ts`).
3. Make an accepted, fully traced lot earn an explicit engine-derived standing or price credit through `settledLotPrice`'s `counterpartyScore` (`src/farmbench/engine/market-sale-paths.ts:123-135`), so "complete chain improves realized cash" is true on success, not only by avoiding a fine.
4. Reconcile the two standing stores so a `livestock_buyer` penalty is visible to the buyer used by later sales.

## Evidence

Source-verified: `food-safety.ts:90-92,98-172`; `registry-livestock-sales.ts:100-110,156-168,224-254,269-347,643-695`; `markets.ts:185-193,1063-1075`; `market-channels.ts:109-152`; `reputation.ts:154-161`; `docs/reference/scripted-year-baseline.json:4,22`. Probe: one seed-1 dispatcher attempt failed with `Canonical JSON does not allow values of type undefined` (exit 1) — see folder README.
