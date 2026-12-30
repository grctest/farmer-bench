# 03 — Source register check

## Scope

Trace the source-register assertion and test whether it rejects untagged constants.

## Source trace (live callers)

`src/farmbench/catalog/loader.ts#buildCatalogBundle` calls, in order:

1. `assertSourceRegister(SOURCE_REGISTER)` — shape, source/citation, tolerance, URL, duplicate ids (`src/farmbench/catalog/source-register.ts#assertSourceRegister`).
2. `assertSourceRegisterRequired(SOURCE_REGISTER)` — every register row is in the required or non-required list, and every required/non-required id exists (`#assertSourceRegisterRequired`).
3. `assertCatalogConstantBindings([...SOURCE_REGISTER ids, ...PROVISIONAL_REGISTER ids])` — every entry in `CATALOG_CONSTANT_BINDINGS` has a register row (`src/farmbench/catalog/constant-inventory.ts#assertCatalogConstantBindings`).
4. `assertCatalogConstantBindingsResolve` — each binding's file and exported symbol exist.
5. `assertSourceRegisterCitationsResolve` — every `src/farmbench/*.ts#Symbol` citation resolves.
6. `assertOperatorEvidenceRegistered` → `assertSourceProvenanceEvidence` — operator rows carry `evidenceFile`, `datasetId` and the pinned content hash.

## Seed-1 result

- `assertSourceRegister(SOURCE_REGISTER)` passes; 97 rows, 88 required, coverage 88/88 (100%).
- A row with empty `source`/`citation` throws `source probe-untagged-price needs a source and citation`.
- An unaccounted row (`probe-unaccounted-price`) is **not** rejected by `assertSourceRegister` alone (it passes row shape), but `assertSourceRegisterRequired` throws `unaccounted register rows: probe-unaccounted-price`.
- Dropping `EXCHANGE_FEE_BPS` from registered ids makes `assertCatalogConstantBindings` throw `constant inventory entries have no source or provisional register row: EXCHANGE_FEE_BPS`.
- Removing the content hash from an operator row makes `assertSourceProvenanceEvidence` throw `source forecast-central-80-coverage has no matching operator evidence content hash`.

Evidence: `probes/probe-02-bundle-and-registers.seed1.out`.

## What works

The live load path is fail-closed for malformed rows, missing required register rows, missing citation targets and missing operator evidence hashes. `SOURCE_REGISTER` is not advisory-only: `src/farmbench/engine/perennial-blocks.ts#fastBearingProvisionalHaircutPct` reads its tolerance, and `assertSourceProvenanceEvidence` runs at load.

## What is broken or missing

1. **`assertSourceRegister` itself does not detect "untagged constants".** The name is misleading: it only validates the rows it is given. Coverage is enforced by `assertSourceRegisterRequired` and `assertCatalogConstantBindings`, both of which are called too, so the load path is still guarded for the known lists.
2. **`CATALOG_CONSTANT_BINDINGS` is a 3-entry manual allowlist.** No check enumerates exported engine prices or scans for numeric settlement literals. A new price constant that is not added to the inventory and not added to the source/provisional registers passes every load check (`source-verified`). This is finding F1 in [findings-and-fixes.md](findings-and-fixes.md).
3. **Docs row-count drift.** `lat.md/catalog-domains.md#Registers and realism data` says 95 source rows / 78 `none` in `summarizeProvenance`; the register has 97 rows / 80 `none` (`probe-02` and `summarizeProvenance(SOURCE_REGISTER)`). Low severity, but the docs should not claim a false total.

## Fix

- Extend the inventory source or emit `CATALOG_CONSTANT_BINDINGS` from a scan/registry of exported engine constants, and add a test that fails when a new engine settlement constant has no register row.
- Correct the row counts in `lat.md/catalog-domains.md#Registers and realism data`.

## Evidence

- `probes/probe-02-bundle-and-registers.seed1.ts` / `.out`.
- `src/farmbench/catalog/source-register.ts#assertSourceRegister`, `#assertSourceRegisterRequired`, `#assertSourceProvenanceEvidence`.
- `src/farmbench/catalog/constant-inventory.ts#CATALOG_CONSTANT_BINDINGS`, `#assertCatalogConstantBindings`.
- `src/farmbench/catalog/loader.ts#buildCatalogBundle`.
