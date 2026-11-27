# Stage 7 — Publication attempt

Publish with the untagged constant through the public tool surface; is it rejected?

**What works [S].** `src/farmbench/catalog/loader.ts#buildCatalogBundle:286-334` rejects schema-invalid tables and dangling cross-references before a run starts, and `validateCatalogValue` (`src/farmbench/catalog/validate.ts`, `lat.md/catalog-domains.md:13`) uses a single strict Ajv instance. So malformed catalog *shape* is blocked. `scripts/catalog_lint.ts` is a `bun run catalog` step in `package.json:19 check` and in `scripts/release.ts#RELEASE_COMMANDS:36`.

**What is broken [S/R].** Publication rejection specifically for *provenance tags* is absent: `scripts/catalog_lint.ts` prints margins and provenance tags as a report (`lat.md/scripts-and-tooling.md:29` calls it "a report rather than a gate"), `assertSourceRegister` is not invoked there, and `calibration:report` — which does run the coverage blockers — is not a release step. `validity:gates --collect` probes showed V8 missing (`missing V1,V2,V3,V4,V5,V8`), so the evidence object carries no provenance-tag status. A price constant with no source or provisional row can enter a run and a published result provided its JSON shape is valid.

**Fix.** Make `catalog` gate fail on `aggregateCoverage(...).missing.length > 0` and `untaggedProvisional(...).untagged.length > 0`, and feed `buildCalibrationRelease` blockers into V8 evidence.
