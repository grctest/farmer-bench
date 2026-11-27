# Stage 6 — Untagged probe

Inject an untagged price constant; is it blocked from reaching the run or published run?

**Source-verified result [S]: not blocked.** There is no runtime path that inspects a constant's tag when the engine reads a price. The price authority for sales is `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` (see `lat.md/catalog-domains.md:36`); it consumes catalog/engine numbers without consulting `SOURCE_REGISTER` or `PROVISIONAL_REGISTER`. `buildCatalogBundle` (`loader.ts:286-334`) validates shapes and cross-references but calls neither assertion helper. `assertSourceRegister` is test-only (stage 3). `assertProvisionalCoverage` runs only in `calibration:report` (stage 4), which is not in `check` or release.

**Runtime probe [R] (bounded to what could be exercised without editing source):** `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` returned 89/100% coverage, and `assertSourceRegister(SOURCE_REGISTER)` did not throw. A synthetic untagged id is detectable by `aggregateCoverage` in principle, but no production caller invokes it on a run or publication path. No source constant was edited; an actual value-level injection probe was therefore **not run** — this finding rests on the caller chain above, not a claimed runtime injection.

**Fix.** Add a load-time check: when `buildCatalogBundle` assembles tables, compute `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` and `untaggedProvisional(...)`, and throw a `FarmBenchValidationError` on any gap so an untagged constant cannot enter a run.
