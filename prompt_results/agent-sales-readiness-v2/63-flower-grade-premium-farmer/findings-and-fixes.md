# Findings and fixes — flower grade-premium farmer

Severity-ranked; each finding is **source-verified**, **runtime-probed**, or **committed-artifact**. Classes: `advisory-only`, `dead/missing`, `silent default`, `caller-supplied price`, `uncalibrated`.

## F-01 — Stale comment in the cited settlement module (Low, documentation drift) — source-verified

`engine/market-sale-paths.ts:119-122` describes the forwarded haircut table as covering "grain, forage, malting, apiary and grain handling" and omits ornamental flowers. The forwarded object at `:128-129` is `grade-discounts.ts#GRADE_DISCOUNTS`, whose florist keys are present at `grade-discounts.ts:61-64`. An agent may conclude the florist ladder is missing and invent a caller-side grade path.
**Fix:** amend the comment to list `florist_a/b/c/cull` and link `[[grade-discounts.ts#GRADE_DISCOUNTS]]`. Comment-only change.

## F-02 — `buyerStandingPriceMultiplier` is not the florist standing path (Medium, advisory-only) — source-verified

Definition `engine/apiary-quality.ts:443`; callers `apiary-quality.ts:891` (honey sale) and `engine/observe-views.ts:858` (readout). The live direct-bunch path is `directPremiumPct`/`directSalePriceCents` (`engine/direct-channels.ts:92-112`), called from `tools/registry/market-channels.ts:928` with `getBuyerStanding(...).score` from `:728-729`. An agent checking only the prompt-named symbol cannot predict bunch proceeds.
**Fix:** either route direct-channel settlement through a shared standing multiplier that both honey and florist paths call, or update `lat.md/flowers#Markets and settlement` and prompt-facing docs to cite `directPremiumPct` as the florist standing authority.

## F-03 — `gradeMultiplier` has no flower-sale caller (Medium, advisory-only) — source-verified

Definition `engine/market-sale-paths.ts:316-320`; live callers are `tools/livestock/registry-livestock-sales.ts:204,207,528`, `registry-apiary-harvest.ts:247,250,267`, `registry-livestock-bees-storage.ts:69,74`, `engine/animal-enterprises.ts:252`. Flower price uses `qualityAdjustedPriceCents` (`:158-166`) through `settledLotPriceCents` (`:205`). Two grade math helpers coexist; edits to `GRADE_DISCOUNTS` must keep both aligned (currently derived at `:305-313`).
**Fix:** consolidate by having `qualityAdjustedPriceCents` call `gradeMultiplier` (or vice versa), and add a test asserting a `florist_c` lot pays strictly less than `florist_a` through a real `sell_spot`/`sell_direct` dispatch.

## F-04 — No non-proxy fixed-seed proof; proxy lens only (High, advisory-only evidence) — committed-artifact

`proxyLens` (`runner/lifecycle-drivers-environmental.ts:1453-1456`); lens 63 at `:1497-1504`. `docs/reference/scripted-year-baseline.json` publishes seed-3 **cash** delta **8,947c**, `pass: true` — a priced proxy, not an `florist_a` vs `florist_c` sale comparison. No fresh seed-1 probe could run here (F-05).
**Fix:** add a non-proxy counterfactual with `florist_a` and `florist_c` lots on seed 1, dispatch `sell_direct` through `florist_direct`, and assert the cash ratio follows the published haircuts and that a caller `grade:'florist_a'` does not move the cull-lot payable amount.

## F-05 — Runtime probe unavailable (Info, environment fault) — runtime-probed

`bun src/farmbench/cli.ts run --seed 1` could not run: `bun` absent; `node v26.13.1 --experimental-strip-types` aborts with `ERR_UNSUPPORTED_ESM_URL_SCHEME ... 'bun:'`. No engine defect inferred.
**Fix:** rerun on a host with Bun 1.3.14 and attach the observed delta to stages 4 and 8.

## F-06 — Prompt's `florist_cull` is implemented as `cull` (Low, naming mismatch) — source-verified

`engine/flower-contract.ts#FLOWER_GRADES` (`:33-39`) emits `florist_a`, `florist_b`, `florist_c`, `cull`; `engine/direct-channels.ts#CULL_GRADE` (`:54`) is `cull`; `engine/grade-discounts.ts:64` prices `cull` at 0.65. There is no `florist_cull` key, so a caller sending that literal would fall through to `DEFAULT_GRADE_DISCOUNT` 0.05 (`market-sale-paths.ts:141`) instead of 0.65. No live path emits `florist_cull`, so this is a label/alias risk rather than a current mint seam.
**Fix:** add a documented `florist_cull` alias to the canonical table mapping to the same 0.65 rate, or update the prompt/docs to name `cull` as the fourth ladder rung.

## Now fixed since the original audit (verified, not findings)

- All four florist haircuts are in the canonical table (`engine/grade-discounts.ts:61-64`): 0 / 0.08 / 0.22 / 0.65 — the old "all four fall to 5% default" premise is resolved.
- `CANONICAL_GRADE_DISCOUNTS` is the same object as `GRADE_DISCOUNTS` (`grade-discounts.ts:82-83`), and `market-sale-paths.ts:128-129` forwards it unchanged.
- Grade is stamped from persisted stand health (`engine/flower-quality.ts#flowerHarvestGrade`, `:53-64`) and read from the lot at sale (`market-sale-paths.ts:208-211`).
- Booked lot value is capped by the graded quote and a zero quote stays zero (`market-sale-paths.ts:219-229,261-289`).
- Caller grade/price keys are reported ignored (`tools/registry/market-channels.ts:691-699`, `tools/registry/markets-tool-sell-spot.ts:95`).

## Verified working (not findings)

- Standing is a live input to the bunch price: `directPremiumPct` (`:92-98`), `directSalePriceCents` (`:101-112`), `clampStanding` (`:208-210`), called at `market-channels.ts:928`.
- `GRADE_MULTIPLIERS` derives from the same canonical table (`market-sale-paths.ts:305-313`), so the two math paths agree today.
