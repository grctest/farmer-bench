# Findings and fixes - catalog provenance register

Verdict: **Fail** (lens: untagged constants cannot reach a published run). Source-only audit; runtime not re-probed.

## High

### H-1 Untagged catalog constants bypass both registers and can reach a published run

- Evidence: `buildCatalogBundle` (`src/farmbench/catalog/loader.ts:357-368`) asserts register row validity, operator evidence and coverage of `REQUIRED_SOURCE_CONSTANT_IDS` only. Catalog price fields are untagged (`src/farmbench/catalog/products.ts:78-84`) and cross-reference checks verify ids only (`loader.ts:526-542`). `hashCatalogProvenance` (`loader.ts:331-337`) hashes registers, not catalog constants, and the season-report check compares only that digest (`src/farmbench/season/reports.ts:619-623`). The publication gate never sees a catalog hash; its mandatory gate ids are V1-V9/V13 (`src/farmbench/validity/gates.ts:287-298`).
- Impact: injecting or editing a price constant passes load, run creation (`src/farmbench/engine/facade.ts:223`) and publication.
- Fix: add a total constant-to-register coverage assertion in `buildCatalogBundle` for every settling catalog field (start with `products.products[].base_price`, `price_indices`, finance terms), and a mandatory publication gate comparing `hashCatalogBundle` with an expected release digest.

### H-2 Provisional register is not enforced on catalog load

- Evidence: `assertProvisionalCoverage` is called only from `scripts/calibration-report.ts:1264`; `assertProvisionalRegister` (`src/farmbench/catalog/provisional.ts:939`) has test-only callers (`tests/unit/catalog/source-register.test.ts:101`, `tests/unit/v6-counterfactual-docs.test.ts:40`). `buildCatalogBundle` calls neither.
- Impact: a season runs with incomplete provisional coverage; a new uncalibrated constant is never noticed.
- Fix: call `assertProvisionalRegister(PROVISIONAL_REGISTER)` and `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceIds)` in `buildCatalogBundle`; add a reverse check for new uncalibrated constants.

## Medium

### M-1 `provenanceGapReport` opt-in is unreachable from the public tool surface

- Evidence: `src/farmbench/tools/registry/observe.ts:322-328` reads `includeProvenanceGapReport`; it is absent from the `get_observation` entry in `src/farmbench/tools/input-schema-fallbacks.json` and from `fallbackArgKeysFor` (`src/farmbench/tools/input-schema-fallbacks.ts:1411`), and the generated schema is closed (`src/farmbench/tools/registry.ts:389-418`). Nothing else sets the invoke-context flag.
- Fix: add the key to the fallback table (and regenerate JSON) or give `get_observation` an explicit input schema; alternatively include `provisionalGaps` by default.

### M-2 Publication gate treats operator-evidence integrity as optional

- Evidence: `src/farmbench/validity/publish-gate.ts:96` reads it, `:122-125` surfaces it only if present and shape-valid; absence cannot fail `allowed`. `operatorEvidenceIntegrityValid` (`src/farmbench/validity/gates.ts:414-431`) trusts `verified === matches` without re-reading the evidence file.
- Fix: require a verified report in the mandatory gate set and recompute `verifyOperatorEvidenceIntegrity` inside the gate.

### M-3 `assertSourceRetrievalEvidence` is dead surface

- Evidence: definition at `src/farmbench/catalog/source-register.ts:1742`; no caller in `src/`, `scripts/` or `tests/`. Under the no-URL policy every row has `url: null` (`lat.md/catalog-domains.md:21`), so wiring it would reject all required constants.
- Fix: remove it, or convert it to a non-throwing evidence report and document that retrieval is intentionally absent.

## Low

### L-1 Register size drift between docs and source

- Evidence: docs state 95 rows (`lat.md/catalog-domains.md:21`, `lat.md/provenance-integrity.md#Provenance and integrity#Cross-linking`); `SOURCE_REGISTER` has 94 (`constantId:` count in `source-register.ts:63-1516`).
- Fix: correct the doc count or restore the missing row.

### L-2 Status summary is aggregate-only

- Evidence: `evidenceStatusReport` (`src/farmbench/catalog/evidence-status.ts:63-97`) publishes counts plus only `sourced`/`verified`/`operatorSupplied`/`retrievalBacked` id lists; `provisional` and `untracked` ids are not exposed unless the unreachable gap report is used (M-1).
- Fix: include sorted `provisional` and `untracked` ids in the summary.

## Info

### I-1 Hash binding itself is correct

`hashCatalogProvenance` is embedded in `hashCatalogBundle` (`src/farmbench/catalog/loader.ts:421-455`), stamped on the loaded bundle (`loader.ts:415-416`), bound to the run (`src/farmbench/engine/facade.ts:223`) and guarded on restore (`facade.ts:262-265`). The defect is coverage of constants, not the hash mechanism.
