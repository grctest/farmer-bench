# Findings and fixes - catalog provenance register

Severity summary: **5 High, 7 Medium, 4 Low (16 findings)**.

Static audit only: no tests, benchmarks or season simulations were run. Each
finding cites a file/symbol pair and the caller chain (or the grep-verified absence
of one).

| Id | Severity | Finding |
|---|---|---|
| PROV-01 | High | No constant-to-register binding: untagged constants pass every load check |
| PROV-02 | High | Provisional register is not validated at load; coverage is release-script-only |
| PROV-03 | High | Publication gate is blind to catalog provenance |
| PROV-04 | High | Operator-evidence file hash is never verified on a live path |
| PROV-05 | High | Register projection cannot report `untagged`; the tag is structurally unreachable |
| PROV-06 | Medium | Agent sees counts only, and the documented gap-report opt-in is unreachable |
| PROV-07 | Medium | Per-field `evidenceStatus` is hardcoded to the silt-loam constant |
| PROV-08 | Medium | `LoadedCatalogBundle.provenance` is written but never read |
| PROV-09 | Medium | One catalog digest conflates tables and registers; no released catalog hash is pinned |
| PROV-10 | Medium | Provisional values are untyped strings parsed ad hoc by consumers |
| PROV-11 | Medium | Register rows can be phantoms; nothing checks a constant id resolves |
| PROV-12 | Medium | Docs overstate the register (95/78 vs 94/77, "fails closed"); `ProvenanceGapReport.total` is misnamed |
| PROV-13 | Low | `assertCalibrationSourceCoverage` is exported but never called; release duplicates it inline |
| PROV-14 | Low | `farmbench catalog check` prints the bundle hash but not the register hash |
| PROV-15 | Low | `FISH_CENTS_PER_LB` fallback is unreachable while the register row is valid |
| PROV-16 | Low | Editing a register citation changes the run's `catalogHash` |

---

## High

### PROV-01 - No constant-to-register binding: untagged constants pass every load check

- **Where:** `src/farmbench/catalog/loader.ts#buildCatalogBundle` (lines 357-369);
  `src/farmbench/catalog/source-register.ts#assertSourceRegister` (line 1728);
  `src/farmbench/catalog/source-register.ts#aggregateCoverage` (line 1748).
- **Chain:** `createRun` (`src/farmbench/engine/facade.ts:190`) →
  `loadCatalogBundle` (`src/farmbench/catalog/loader.ts:209`) →
  `buildCatalogBundle` → `assertSourceRegister(SOURCE_REGISTER)` /
  `assertSourceRegisterRequired(SOURCE_REGISTER)` /
  `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)`. Every input is
  a register or a static list; no catalog table is ever compared with it.
  `REQUIRED_SOURCE_CONSTANT_IDS` is itself defined as a subset of the register, so
  the coverage check cannot fail after `assertSourceRegisterRequired` passes.
- **Why it matters:** a new catalog JSON price or engine price literal has no
  register row and nothing notices. Examples with live settlement callers and
  zero register rows: `src/farmbench/engine/markets.ts#EXCHANGE_FEE_BPS` (read at
  `markets.ts:179`), `src/farmbench/engine/machinery.ts#AUCTION_COMMISSION_RATE`
  (`machinery.ts:2118`), `src/farmbench/engine/market-sale-paths.ts#MALTING_PREMIUM_CENTS_PER_BU`
  (`tools/registry/logistics.ts:1852`, `markets-specialty.ts:1529`). The lens
  "unsourced or untagged constants cannot reach a run" does not hold.
- **Fix:** add `src/farmbench/catalog/constant-inventory.ts#CATALOG_CONSTANT_BINDINGS`
  (`constantId → { file, symbol, unit, read() }`); derive
  `REQUIRED_SOURCE_CONSTANT_IDS` from it; in `buildCatalogBundle` require every
  inventory id to have a source row and every register id to exist in the
  inventory. For catalog JSON, have each priced record carry a `constantId` and
  walk the tables in `validateCrossReferences` (`loader.ts:473`).

### PROV-02 - Provisional register is not validated at load; coverage is release-script-only

- **Where:** `src/farmbench/catalog/provisional.ts#assertProvisionalRegister`
  (line 940) and `#assertProvisionalCoverage` (line 970).
- **Chain:** the only production caller of coverage is
  `scripts/calibration-report.ts:1264` inside `buildCalibrationRelease`, run by
  `scripts/release.ts:129-139`; it is absent from `bun run check`
  (`package.json:15`) and from `createRun`. `assertProvisionalRegister` is called
  only from `tests/unit/catalog/source-register.test.ts:119` and
  `tests/unit/v6-counterfactual-docs.test.ts:41`.
- **Why it matters:** duplicate ids, empty owner/issue/value, a negative tolerance
  or `sourceId !== constantId` load cleanly. A low-confidence source row without a
  provisional row is rejected only if the release calibration script is run; a
  scored run, season report or publication can proceed without it.
- **Fix:** call both assertions from `buildCatalogBundle`
  (`src/farmbench/catalog/loader.ts:357`), before `hashCatalogBundle`.

### PROV-03 - Publication gate is blind to catalog provenance

- **Where:** `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`
  (lines 63-149); `src/farmbench/validity/gates.ts#ValidityEvidence` (line 274).
- **Chain:** `farmbench publish --evidence` → `runCli` →
  `evaluatePublicationGate` → `evidenceFromInput` → `buildValidityEvidence`
  (`src/farmbench/validity/evidence.ts`) → `validityReleaseReport`
  (`gates.ts:478`) → `allowed` (`publish-gate.ts:98`). `ValidityEvidence` has no
  catalog-provenance field; the only provenance-adjacent field is the optional
  `operatorEvidenceIntegrity`. `catalogProvenanceRegister` is referenced only by
  `src/farmbench/public/ops-validity.ts` and the dashboard route
  `src/_elysia/app/src/routes/runs.ts:698` (repo-wide grep).
- **Why it matters:** an untagged constant cannot change the publish verdict.
- **Fix:** add `catalogProvenance` to `ValidityEvidence`, parse it in
  `evidence.ts`, and fail publication when `counts.untagged > 0`,
  `uncoveredLowConfidence.length > 0` or the operator evidence hash does not
  verify.

### PROV-04 - Operator-evidence file hash is never verified on a live path

- **Where:** `src/farmbench/catalog/operator-evidence-integrity.ts#verifyOperatorEvidenceIntegrity`
  (line 74); `src/farmbench/catalog/source-register.ts#assertSourceProvenanceEvidence`
  (line 1867).
- **Chain:** `verifyOperatorEvidenceIntegrity` is exported from
  `src/farmbench/public/ops-validity.ts:9` and has no caller in `src/` or
  `scripts/` (grep; only its definition and barrel/api-manifest entries).
  `assertOperatorEvidenceRegistered` at load
  (`src/farmbench/catalog/loader.ts:347-354`) calls
  `assertSourceProvenanceEvidence`, which only checks that each operator row
  *declares* `contentHash === OPERATOR_EVIDENCE_CONTENT_HASH`; it never opens
  `scripts/data/calibration-evidence.json`. `assertSourceRetrievalEvidence`
  (`source-register.ts:1824`) has no caller at all.
- **Why it matters:** the checked-in operator file can change (its own
  `contentHash` field included) and no load, release or publication check fails.
  The publication gate only sees an operator-supplied `operatorEvidenceIntegrity`
  object, shape-checked by `gates.ts#operatorEvidenceIntegrityValid` (line 453),
  which can be omitted or fabricated.
- **Fix:** call `await verifyOperatorEvidenceIntegrity()` from
  `buildCatalogBundle` (or from `createProductionVerifiers` in
  `src/farmbench/validity/production-verifiers.ts`) and fail closed on
  `verified: false`; delete `assertSourceRetrievalEvidence` or wire it into the
  same check.

### PROV-05 - Register projection cannot report `untagged`; the tag is structurally unreachable

- **Where:** `src/farmbench/validity/catalog-provenance.ts#catalogProvenanceConstantIds`
  (lines 147-155), `#catalogProvenanceTag` (101-113),
  `#catalogProvenanceRegister` (163-194).
- **Chain:** the projection maps over
  `SOURCE_REGISTER ∪ PROVISIONAL_REGISTER ∪ REQUIRED_SOURCE_CONSTANT_IDS`. Load
  asserts `REQUIRED_SOURCE_CONSTANT_IDS ⊆ SOURCE_REGISTER`
  (`source-register.ts:1656-1688`), and the register has 94 rows, so the union is
  exactly the 94 source ids. Every one is either operator-supplied or provisional
  status, so `counts.untagged` is always 0 and the `'untagged'` branch (line 112)
  is never reached through the projection.
- **Why it matters:** the one view whose documented purpose is classifying
  constants as `sourced | decision | provisional | untagged` cannot detect the
  case it is named for. It is advisory (`standing: 'advisory'`, line 193) and only
  reaches the dashboard.
- **Fix:** feed the projection from the constant inventory (PROV-01), not from the
  registers themselves; add a test that an inventory constant absent from both
  registers yields `untagged`.

## Medium

### PROV-06 - Agent sees counts only, and the documented gap-report opt-in is unreachable

- **Where:** `src/farmbench/tools/registry/observe.ts:323-350`;
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (line 1401).
- **Chain:** `get_observation` → `evidenceStatusSummary: evidenceStatusReport()`
  (always). `includeProvenanceGapReport` is absent from
  `TOOL_ARG_KEYS_BY_NAME`/`COMMON_TOOL_ARG_KEYS` and thus from the generated
  closed schema (`src/farmbench/tools/registry.ts#fallbackInputSchema`, line 435);
  the invoke-context branch has no caller in `src/` or `scripts/`.
- **Why it matters:** `lat.md/catalog-domains.md` advertises the opt-in, but neither
  an agent nor an operator can use it through the tool surface; and the agent gets
  no register rows, values, tolerances or per-constant tags - only aggregate
  counts.
- **Fix:** add the flag to the tool schema (or a `get_catalog_provenance` read
  tool returning `catalogProvenanceRegister()`), and document it in the tool
  description and prompt.

### PROV-07 - Per-field `evidenceStatus` is hardcoded to the silt-loam constant

- **Where:** `src/farmbench/engine/observe.ts:4403-4411`.
- **Chain:** `buildObservation` → `fields.map(...)` →
  `evidenceStatusFor('soil-silt-loam-field-capacity-mm')` for every field,
  regardless of `field.soil.texture` (`src/farmbench/engine/state/field-state.ts:48`),
  although `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture` has per-texture
  values (silt loam 200 at `soil.ts:163`).
- **Why it matters:** the provenance label is observability-only but wrong for any
  non-silt-loam field, telling an agent the silt-loam constant's confidence applies
  to its soil.
- **Fix:** map `field.soil.texture` to its source constant id beside
  `fieldCapacityMmForTexture`, or drop the per-field label.

### PROV-08 - `LoadedCatalogBundle.provenance` is written but never read

- **Where:** `src/farmbench/catalog/loader.ts:128-131` (interface) and line 416
  (write).
- **Chain:** grep for `catalog.provenance`, `catalog?.provenance` and
  `bundle.provenance` over `src/farmbench` and `src/_elysia` returns no matches;
  `buildCatalogBundle` is the only writer.
- **Why it matters:** it is a published field that promises a separable register
  identity which nothing consumes; the register hash is only reachable through
  `hashCatalogProvenance()` re-computation.
- **Fix:** consume it in run metadata/`catalog check` (PROV-14) or remove it.

### PROV-09 - One catalog digest conflates tables and registers; no released catalog hash is pinned

- **Where:** `src/farmbench/catalog/loader.ts#hashCatalogBundle` (line 468);
  `release-manifest.json` (`"catalogs": "see farmbench catalog check"`).
- **Chain:** `hashCatalogBundle` includes both all 32 tables and
  `hashCatalogProvenance()`; `FarmRun.catalogHash` is that single digest
  (`src/farmbench/engine/facade.ts:223`) and reaches
  `ResultProvenance.catalogHash` (`src/farmbench/season/attempt.ts:109,381`).
- **Why it matters:** a run card cannot distinguish a data edit from a register
  citation edit, and there is no committed reference hash to check a run against.
- **Fix:** publish `catalogProvenanceHash` separately (additive field) and pin the
  released `catalogHash` in `release-manifest.json`, verified by
  `scripts/release-check.ts` and the publication gate.

### PROV-10 - Provisional values are untyped strings parsed ad hoc by consumers

- **Where:** `src/farmbench/catalog/provisional.ts:6` (`value: string`),
  `src/farmbench/engine/animal-enterprises.ts:91-92`
  (`Number.parseFloat` + finite/positive), `src/farmbench/engine/perennial-blocks.ts:222-230`.
- **Chain:** `fishProvisionalPrice()` (`animal-enterprises.ts:81`) →
  `PROVISIONAL_REGISTER.find(...)` → `parseFloat(catalogEntry.value)` → fish
  valuation at 1352/1602/1614. `assertProvisionalEstimate`
  (`provisional.ts:904`) only checks `value.length > 0`.
- **Why it matters:** a unit or formatting typo in a register value silently
  changes a settled price; no unit is enforced against the consumer.
- **Fix:** type the value (`{ number: number; unit: string }`) or validate it
  against `unit` in `assertProvisionalEstimate`, and make consumers require an
  exact unit match.

### PROV-11 - Register rows can be phantoms; nothing checks a constant id resolves

- **Where:** `src/farmbench/catalog/source-register.ts#assertSourceRecord` (line 1691),
  `#assertSourceRegisterRequired` (1656).
- **Chain:** `buildCatalogBundle` → both asserts. They check row shape and
  required/non-required classification, not whether the `constantId` is used
  anywhere in `src/` or `catalog/data/`.
- **Why it matters:** a row added to the register and to the required list would
  report 100% coverage while describing nothing. The register can overstate as
  well as under-report.
- **Fix:** inventory cross-check (PROV-01); fail on register ids absent from the
  inventory.

### PROV-12 - Docs overstate the register; `ProvenanceGapReport.total` is misnamed

- **Where:** `lat.md/catalog-domains.md` line 21, `lat.md/provenance-integrity.md`
  line 49; `src/farmbench/catalog/evidence-status.ts#provenanceGapReport`
  (lines 99-114).
- **Chain:** code counts are 94 source rows (93 low confidence, 17
  operator-dataset), 94 provisional rows, and 77 non-operator URL-less rows;
  `provenanceGapReport().total` is `provisionalGaps.length`, not the coverage
  total (`coverage.required` is 88).
- **Why it matters:** the docs claim "All 95 register rows", "total drops from 95
  to 78" and that provisional coverage "fails closed", while the actual count is
  94/77 and the check lives only in the release script.
- **Fix:** update the docs and rename `total` to `provisionalGapCount` (or set it
  to the coverage total).

## Low

### PROV-13 - `assertCalibrationSourceCoverage` is exported but never called; release duplicates it inline

- **Where:** `src/farmbench/validity/calibration-coverage.ts:88`;
  re-exported by `src/farmbench/validity/calibration.ts:14-22`.
- **Chain:** grep finds no call site in `src/` or `scripts/`; `scripts/calibration-report.ts:1301-1359`
  recomputes `summarizeCalibrationSourceCoverage` and folds the same conditions into `ok`.
- **Why it matters:** two implementations of one rule; the assert can drift or stay
  dead while the report looks guarded.
- **Fix:** call `assertCalibrationSourceCoverage` from the report (or delete it and
  keep one implementation).

### PROV-14 - `farmbench catalog check` prints the bundle hash but not the register hash

- **Where:** `src/farmbench/cli/commands/catalog.ts:39`.
- **Chain:** `runCatalogCommand` → `loadCatalogBundle()` → output
  `catalogHash: bundle.hash`; `bundle.provenance` is available and omitted.
- **Why it matters:** an operator cannot see which half of the catalog identity
  changed, nor the register summary.
- **Fix:** print `catalogProvenance: bundle.provenance` and
  `summarizeProvenance(SOURCE_REGISTER)` alongside.

### PROV-15 - `FISH_CENTS_PER_LB` fallback is unreachable while the register row is valid

- **Where:** `src/farmbench/engine/animal-enterprises.ts:65,102-107`.
- **Chain:** `fishProvisionalPrice()` reads the `fish-cents-per-lb` provisional row; the row exists with value `500` and parses finite/positive, so the `source: 'provisional'` branch is never taken in a normal run. `FISH_CENTS_PER_LB` is also duplicated in the register value.
- **Why it matters:** two authorities for one price; only the register value is hashed into the catalog.
- **Fix:** delete the fallback (throw when the row is missing/invalid) or make the register the only constant.

### PROV-16 - Editing a register citation changes the run's `catalogHash`

- **Where:** `src/farmbench/catalog/loader.ts#hashCatalogProvenance` (line 336-342).
- **Chain:** the whole `SourceRecord` (citation, edition, applicableRange) is hashed into `bundle.hash` → `FarmRun.catalogHash` → `ResultProvenance.catalogHash`.
- **Why it matters:** a documentation-only edit invalidates run identity and replay comparability, which is surprising and makes provenance churn costly.
- **Fix:** hash only the load-bearing fields (`constantId`, `confidence`, `tolerancePct`, `unit`, `evidenceKind`, `contentHash`) under a versioned projection, and publish the full register separately.
