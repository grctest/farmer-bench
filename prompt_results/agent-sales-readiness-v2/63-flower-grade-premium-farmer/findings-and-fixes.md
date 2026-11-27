# Findings and fixes — flower grade-premium farmer

Evidence is source-verified unless a runtime probe result is quoted. Defect classes: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — Stale comment in the cited settlement module (Low, documentation drift)

- Evidence: `engine/market-sale-paths.ts:119-122` describes the forwarded haircut table as covering "grain, forage, malting, apiary and grain handling" and omits ornamental flowers. The forwarded object (`market-sale-paths.ts:128-129`) is `grade-discounts.ts#GRADE_DISCOUNTS`, whose florist keys are present at `grade-discounts.ts:58-64`. Runtime probe confirmed identity and rates.
- Impact: an agent reading the cited module may conclude the florist ladder is missing and invent a caller-side grade path.
- Fix: amend the comment at `market-sale-paths.ts:119-122` to list `florist_a/b/c/cull` and link `grade-discounts.ts#GRADE_DISCOUNTS`. No code change needed.

## F-02 — `buyerStandingPriceMultiplier` is not the florist standing path (Medium, advisory-only)

- Evidence: definition `engine/apiary-quality.ts:443`; callers `apiary-quality.ts:891` (honey sale) and `engine/observe-views.ts:858` (readout). The live direct-bunch path is `directPremiumPct`/`directSalePriceCents` (`engine/direct-channels.ts:92-112`), called from `tools/registry/market-channels.ts:928` with `getBuyerStanding(...).score` from `:728-729`.
- Impact: the prompt's standing-to-price symbol is not the one that moves flower cash; an agent that only checks `buyerStandingPriceMultiplier` cannot predict bunch proceeds.
- Fix: either route direct-channel settlement through a shared standing multiplier that both honey and florist paths call, or update `lat.md/flowers#Markets and settlement` and the prompt-facing docs to cite `directPremiumPct` as the florist standing authority.

## F-03 — `gradeMultiplier` has no flower-sale caller (Medium, advisory-only)

- Evidence: definition `engine/market-sale-paths.ts:316-320`; live callers are `tools/livestock/registry-livestock-sales.ts:204,207,528`, `registry-apiary-harvest.ts:247,250,267`, `registry-livestock-bees-storage.ts:69,74`, `engine/animal-enterprises.ts:252`. Flower price uses `qualityAdjustedPriceCents` (`market-sale-paths.ts:158-166`) through `settledLotPriceCents` (`:215`).
- Impact: two grade math helpers exist for different product families; future edits to `GRADE_DISCOUNTS` must keep both aligned (currently they are, via derivation at `:305-313`).
- Fix: consolidate by having `qualityAdjustedPriceCents` call `gradeMultiplier` (or vice versa) so there is one arithmetic authority, and add a test asserting a `florist_c` lot pays strictly less than `florist_a` through the actual `sell_spot`/`sell_direct` dispatch.

## F-04 — No fixed-seed runtime proof; proxy lens only (High, advisory-only evidence)

- Evidence: `bun src/farmbench/cli.ts run --seed 1` attempted five times, all aborted before dispatch with injected `EIO` on CLI command modules. Registered lens: `proxyLens(marketLens('63-flower-grade-premium-farmer', 'florist grade premium (priced proxy)', 610, 300))` at `runner/lifecycle-drivers-environmental.ts:1497-1504`, with `proxyLens` defined at `:1453-1456` as an advisory seam priced proxy.
- Impact: no committed 365-day artifact shows florist haircuts or standing multipliers landing in cash/NAV/standing.
- Fix: add a non-proxy counterfactual with arms `florist_a` vs `florist_c` lots on seed 1, dispatch `sell_direct` through `florist_direct`, and assert cash delta ratio matches 1 : 0.78 and that a caller `grade:'florist_a'` on the cull lot does not change the payable amount.

## F-05 — Informational: probe environment fault (Info)

- Evidence: five CLI attempts returned `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<run|archive-run|timeline|report>.ts"`. No engine code was reached, so no engine defect is inferred.
- Fix: rerun on a host without injected read faults and attach the ledger delta to stages 5 and 8.

## Verified working (not findings)

- Four florist haircut keys present in the canonical table; identity alias confirmed by runtime probe (`grade-discounts.ts:21-83`).
- State-derived grade at harvest (`crop-quality.ts:782`) and at sale (`drying.ts:803-829`; `market-sale-paths.ts:208-211`).
- Caller grade/price keys ignored (`market-channels.ts:691-699`; `markets-tool-sell-spot.ts:95`; `markets-specialty.ts:1365-1379`).
- Booked value capped by the graded quote and zero quote stays zero (`market-sale-paths.ts:221-229,270-281`).
