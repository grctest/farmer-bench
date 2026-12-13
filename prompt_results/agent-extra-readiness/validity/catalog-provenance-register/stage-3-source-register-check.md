# Stage 3 - Source register check

Question: does asserting the source register reject untagged constants?

## What works

`SOURCE_REGISTER` (`src/farmbench/catalog/source-register.ts:63`) is a 94-row table (`grep` count of `constantId:` in the array; 93 `low`, 1 `medium`, 0 `high`, all `url: null`, 17 `operator-dataset`). `assertSourceRegister` (`source-register.ts:1646`) validates every row through `assertSourceRecord` and rejects duplicate ids. `buildCatalogBundle` calls it on every load (`src/farmbench/catalog/loader.ts:358`), then `assertOperatorEvidenceRegistered()` (`loader.ts:353`, defined at `loader.ts:344`) checks that every operator-dataset row is document-backed and carries `OPERATOR_EVIDENCE_CONTENT_HASH` via `assertSourceProvenanceEvidence` (`source-register.ts:1784`). Finally `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` throws when any of the 88 required ids is missing (`loader.ts:360-368`). `scripts/catalog_lint.ts:16` asserts the register in CI tooling as well.

## What is broken

The check is an allow-list, not a closure over constants: it rejects *malformed registered rows* and *missing required ids*, never an *unregistered constant*. `assertSourceRegister` iterates `records`, so an extra constant that no row mentions is invisible. A price constant edited in a catalog (e.g. `base_price.amount_cents`, `src/farmbench/catalog/products.ts:78-84`) is never compared against `SOURCE_REGISTER`; `assertProductReferences` (`loader.ts:526-542`) only checks product-to-index/supplier ids.

`assertSourceRetrievalEvidence` (`source-register.ts:1742`) has no caller in `src/`, `scripts/` or `tests/` - it is published-but-dead surface. Wiring it would currently throw for every required constant because all rows have `url: null`; that is consistent with the documented no-URL policy (`lat.md/catalog-domains.md:21`) but leaves the function misleading.

The docs also claim 95 rows (`lat.md/catalog-domains.md:21`, `lat.md/provenance-integrity.md` Cross-linking) while the source has 94.

## Fix

Add a reverse check in `buildCatalogBundle`: every catalog value that feeds settlement must resolve to a register row (start with `products.products[].base_price`, `price_indices`, finance terms). Remove or wire `assertSourceRetrievalEvidence`; if kept for the no-URL policy, make it a report rather than a throwing assertion. Correct the 95-row doc count.

Runtime: not re-probed.
