# Findings and fixes — `seed-* / variety ids`

Severity-ranked from current `src/`. No Critical finding. Runtime not re-probed.

| Sev | ID | Finding |
|---|---|---|
| Medium | F-01 | `realism/seed_skus.json` is a stub; advertised SKU realism coverage absent |
| Medium | F-02 | Provisional per-seed price floors are low-confidence and uncalibrated |
| Low | F-03 | Prompt-cited `rankVarieties` is advisory; live settlement uses `rankVarietiesCanonical` |
| Low | F-04 | Refuge shortfall is a notice plus planting-side block, not an order-time refusal |
| Low | F-05 | Seed prices paid at order (prepaid) with next-morning delivery |

## F-01 (Medium) — Realism seed SKU stub

**Evidence.** `src/farmbench/catalog/data/realism/seed_skus.json:1-12` contains only a single boolean placeholder rule; no SKU realism data is loaded or enforced.

**Exact fix.** Populate the catalog with per-crop seed SKU rules (purity/germination/treatment bands) and load them through `loadRealismCatalogs`/`assertProvisionalCoverage`, or remove the stub and document that SKU coverage lives solely in `seed.json`.

**Regression — positive.** A realism check resolves SKU rules for all 15 seed products.

**Regression — negative.** An unknown SKU id is rejected by the realism catalog assertion.

## F-02 (Medium) — Provisional seed prices

**Evidence.** `seed.json` marks most SKUs 1¢/seed "provisional floor" with confidence `low`; no calibrated bulk-bag anchor.

**Exact fix.** Add source-register entries and calibrated per-unit prices for each seed category (seeds/bu/lb) and update `assertProvisionalCoverage`.

**Regression — positive.** Catalog validation passes with calibrated prices and provenance.

**Regression — negative.** A removed source register entry fails catalog check.

## F-03 (Low) — Ranker citation drift

**Evidence.** `src/farmbench/engine/varieties.ts#rankVarieties:197` is called only by `tools/registry/observe.ts:1396`; live planting/settlement uses `rankVarietiesCanonical:278` and `resolveVarietyTraits` (`crop-completion.ts:331`).

**Exact fix.** Update docs/prompts to cite `rankVarietiesCanonical` as the live ranker and label `rankVarieties` as advisory.

**Regression — positive.** `grep` shows one advisory caller and one settlement caller, each documented.

**Regression — negative.** Removing `rankVarietiesCanonical` breaks the planting path test; removing `rankVarieties` does not.

## F-04 (Low) — Refuge shortfall notice

**Evidence.** `src/farmbench/tools/registry/inputs.ts:308-325` books the order with a `SEED_REFUGE_SHORTFALL` notice; the block applies at planting activation.

**Exact fix.** Either reject at order time with `REFUGE_REQUIRED` and `enablingTool: 'order_input'`, or label the notice explicitly as deferred so agents do not assume compliance at purchase.

**Regression — positive.** A short-refuge trait seed order returns a clear deferred-block notice.

**Regression — negative.** A compliant order books with no notice and plants successfully.

## F-05 (Low) — Prepaid purchase vs delivery

**Evidence.** `input-market.ts:800-812` debits at order; inventory arrives at `deliverDueInputOrders:912`; planting before arrival returns `INSUFFICIENT_INVENTORY` with an alert.

**Exact fix.** Surface `etaTick` in the shortage alert data alongside the enabling tool.

**Regression — positive.** An early `plant_field` returns a shortage alert with an ETA.

**Regression — negative.** After delivery, the same plant order succeeds.
