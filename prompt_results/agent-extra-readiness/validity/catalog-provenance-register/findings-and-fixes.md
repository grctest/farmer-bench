# Findings and fixes — catalog provenance and registers

Severity order: Critical → High → Medium → Low. **[S]** source-verified; **[R]** runtime-probed (`/tmp/opencode/fb023/probe.out`). No source tag was edited and no provenance fabricated.

---

## F1 — High: `assertSourceRegister` has no production caller [S]

**File/symbol:** `src/farmbench/catalog/source-register.ts#assertSourceRegister:1570-1579` (row validation + duplicate id rejection) and `#aggregateCoverage:1590-1604`. Caller grep: only `tests/unit/catalog/source-register.test.ts:24` and `tests/unit/v6-counterfactual-docs.test.ts:42`. `src/farmbench/catalog/loader.ts#buildCatalogBundle:286-334` and `scripts/catalog_lint.ts` never call either.

**Probe [R]:** `assertSourceRegister(SOURCE_REGISTER)` no throw; `aggregateCoverage` → 89/89 covered. The helpers work but are unreachable at load or release.

**Impact:** a malformed or unsourced row is caught in unit tests only; the live run does not assert the register.

**Fix:** call both from `buildCatalogBundle` and fail `bun run catalog` on any `missing` id.

---

## F2 — High: bundle hash does not bind register tags [S]

**File/symbol:** `src/farmbench/catalog/loader.ts#hashCatalogBundle:337-370` canonicalizes 30+ catalog data tables but not `SOURCE_REGISTER`, `PROVISIONAL_REGISTER` or `REQUIRED_SOURCE_CONSTANT_IDS`. `buildCatalogBundle:332` stores that digest as `bundle.hash` → `ResultProvenanceSchema.catalogHash` (`runner/results.ts:181`).

**Impact:** a published run's `catalogHash` cannot prove which provenance tags were in force; tag edits are invisible to tamper detection.

**Fix:** add a canonical `provenance` digest to `CatalogBundle` and include it in `hashCatalogBundle`.

---

## F3 — Medium: coverage blockers are opt-in, absent from `check` and release [S/R]

**File/symbol:** `scripts/calibration-report.ts#buildCalibrationRelease:1065-1071` calls `assertProvisionalCoverage`; `:1084-1094` computes source/provisional gaps. Reachable only via `package.json:37 calibration:report`; absent from `package.json:13 check` and `scripts/release.ts#RELEASE_COMMANDS:30-55`. `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:114-142` requires V8 to be supplied externally; probes show V8 missing in `--self-check` and `--collect`.

**Fix:** run `calibration:report --evidence-out` in `check` and release, then feed the metrics into `validity:gates --collect`.

---

## F4 — Medium: no load-time block for an untagged constant [S]

**File/symbol:** price authority `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` consumes catalog/engine numbers without consulting registers; `buildCatalogBundle:286-334` validates shape only. No source value was edited; an actual injection probe was **not run**.

**Fix:** throw `FarmBenchValidationError` in `buildCatalogBundle` when `aggregateCoverage(...).missing` or `untaggedProvisional(...).untagged` is non-empty.

---

## F5 — Low: no agent-visible register state [S]

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/tools/input-schema-fallbacks.ts` contain no source/provisional fields (grep: zero hits); `src/farmbench/public/catalog.ts:72` exports only the hash helper.

**Fix:** add a `provenance` block to observation and export `assertSourceRegister`/`aggregateCoverage` through the public catalog facet.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Register assertion test-only, not called on load/release [S] |
| F2 | High | Bundle hash omits all provenance tags [S] |
| F3 | Medium | Coverage blockers opt-in; V8 missing in automated gates [S/R] |
| F4 | Medium | Untagged constant not blocked at load — caller-chain finding, no injection probe [S] |
| F5 | Low | No agent-visible provenance state [S] |
