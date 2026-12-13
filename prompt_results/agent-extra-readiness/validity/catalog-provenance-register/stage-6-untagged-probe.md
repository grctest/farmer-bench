# Stage 6 - Untagged probe

Question: inject an untagged price constant; is it blocked from reaching the run or published run?

Batch rules forbid running the dispatcher, so this is a static execution trace of every checkpoint an injected constant would pass.

## Trace

Assume an operator edits a catalog price (e.g. a product `base_price.amount_cents`, schema `src/farmbench/catalog/products.ts:78-84`) or adds a new price index id.

1. Schema parse: `ProductCatalogSchema` (`products.ts:177-193`) accepts any positive integer amount; no provenance field exists on the row.
2. Cross-reference: `assertProductReferences` (`src/farmbench/catalog/loader.ts:526-542`) checks only that `price_index`/`supplier_id` names exist.
3. Register assertion: `assertSourceRegister(SOURCE_REGISTER)` (`loader.ts:358`) iterates the register, not the catalog - the new constant is not in it and is not looked for.
4. Coverage: `aggregateCoverage` (`loader.ts:360-368`) checks the 88 required ids are present in the register; the injected constant is not a required id, so nothing fails.
5. Provisional: `buildCatalogBundle` does not call `assertProvisionalCoverage` (see stage 4), so an uncalibrated value has no second chance.
6. Bundle hash: `hashCatalogBundle` changes (catalog payload changed), but `hashCatalogProvenance` does not - registers are unchanged.
7. Run: the run stores the new `catalogHash` (`src/farmbench/engine/facade.ts:223`); nothing compares it to a baseline.

Result: **not blocked at any checkpoint**. The constant reaches the run and any artifact that carries the catalog hash.

## Fix

Close step 3/4 with a total coverage check (every settling constant must resolve to a register row), and step 6/7 with a publication-gate check against an expected provenance digest. A unit test that injects a fake price and expects a catalog-load failure would pin it.

Runtime: not re-probed; the injected edit was not executed.
