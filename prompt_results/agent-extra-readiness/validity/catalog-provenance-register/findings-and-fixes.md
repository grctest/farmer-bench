# Findings and fixes - catalog-provenance-register

Ranked by severity. Every finding cites a file/symbol pair and the live-caller chain (or the
proven absence of one). No runtime probe was executed; evidence class is source-verified.

---

## CPR-01 - High - Untagged catalog constants are never rejected

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/catalog/loader.ts#buildCatalogBundle`; `src/farmbench/catalog/source-register.ts#assertSourceRegister`; `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage`
- **Why:** `buildCatalogBundle` calls `assertSourceRegister(SOURCE_REGISTER)` and checks
  `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)`
  (`loader.ts:339-348`). Both operate on the register and a hand-maintained required list.
  No caller passes catalog-derived constant ids to either register. `assertProvisionalCoverage`
  is called only from `scripts/calibration-report.ts:1264-1269`, again over
  `SOURCE_REGISTER` ids. Consequently a price added to a catalog file with no register row
  loads, runs and can reach a published report.
- **Exact fix:** add `assertCatalogConstantsRegistered(bundle: CatalogBundle): void` in
  `catalog/loader.ts` that walks the priced/behavioral constants the engine exposes
  (market prices, product prices, option premiums, insurance, input costs, ...), maps each to
  its register id, and throws `FarmBenchValidationError` unless `findSource(SOURCE_REGISTER, id)`
  or a `PROVISIONAL_REGISTER` row with the same `constantId` exists. Call it from
  `buildCatalogBundle` immediately before `hashCatalogProvenance()`. Keep the id mapping in
  one table next to the register so a new constant without a mapping fails.
- **Positive regression:** a catalog price that has a source or provisional row still loads
  and the existing golden catalog hash is unchanged.
- **Negative regression:** inject a new price into a catalog fixture without a register row;
  `loadCatalogBundle()` must throw naming the offending constant. Remove the row from
  `PROVISIONAL_REGISTER` for an existing constant and the same throw must occur.
- **Re-verified:** `buildCatalogBundle` calls only `assertSourceRegister(SOURCE_REGISTER)` and `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` (`loader.ts:339-348`); no exported or internal check accepts a catalog constant id (grep over `src/farmbench/catalog` and call-site reads) (source-verified). Fix is valid; it is the prerequisite for CPR-02 and CPR-03, so land it first.

---

## CPR-02 - Medium - Provisional coverage proves the register, not the catalog

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/catalog/provisional.ts#assertProvisionalCoverage`; callers `scripts/calibration-report.ts:1264-1269`
- **Why:** the assertion's second argument is
  `SOURCE_REGISTER.filter(r => r.confidence === 'low').map(r => r.constantId)`. It can only
  detect a low-confidence *source row* that lacks a provisional row. It says nothing about a
  provisional constant used by the engine that is absent from both registers.
  Related dead surface: `assertSourceRetrievalEvidence` (`source-register.ts:1742`) and
  `assertSourceProvenanceEvidence` (`source-register.ts:1784`) are exported but have no
  caller outside their own module (exhaustive rg in verification.md), so the retrieval /
  document-backing guarantees they encode are advisory only.
- **Exact fix:** derive the required set from the catalog via the CPR-01 mapping and pass it
  to `assertProvisionalCoverage`; or make CPR-01's `assertCatalogConstantsRegistered`
  the single enforcement point and keep `assertProvisionalCoverage` as a register-internal
  consistency check. Either wire `assertSourceProvenanceEvidence` into
  `buildCatalogBundle` for the operator-dataset rows, or stop exporting it.
- **Positive regression:** a fully tagged catalog passes both the register-internal and the
  catalog-derived coverage checks.
- **Negative regression:** drop one provisional row for a constant that is used by the
  engine; the release calibration command must exit 1 with `provisional register missing: <id>`.
- **Re-verified:** `assertProvisionalCoverage` is now at `provisional.ts:965-975`; its only non-test caller is `scripts/calibration-report.ts:1264` (grep over `*.ts`) (source-verified). `assertSourceRetrievalEvidence` (`source-register.ts:1742`) and `assertSourceProvenanceEvidence` (`:1784`) have zero callers anywhere, including tests (source-verified). Fix is valid.

---

## CPR-03 - Medium - Provenance hash binds the whole register, not the constants used

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/catalog/loader.ts#hashCatalogProvenance`; `src/farmbench/season/reports.ts#writeSeasonReport`
- **Why:** `hashCatalogProvenance` hashes `{ sourceRegister, provisionalRegister,
  requiredSourceConstantIds }` (`loader.ts:329-335`). It is a fingerprint of the register
  files, not of the run's consumed constants. Editing an unused row invalidates every stored
  season report (`reports.ts:331`), while adding a used-but-untagged value leaves the
  fingerprint untouched (false negative). `hashCatalogBundle` does include the catalog
  contents (`loader.ts:401-436`), but no gate compares that hash to the register.
- **Exact fix:** persist two values on the season report: `registerFingerprint`
  (today's `hashCatalogProvenance`) and `usedConstantsHash` computed from the catalog
  constants actually consumed (the CPR-01 mapping). Gate the report write on
  `usedConstantsHash`, and treat `registerFingerprint` as an informational baseline. Do not
  fail a stored report merely because an unused register row changed.
- **Positive regression:** editing an unused register row leaves a previously written report
  publishable; editing a used constant's row changes `usedConstantsHash` and blocks.
- **Negative regression:** add an untagged used constant -> `usedConstantsHash` mismatch and
  the report write throws.
- **Re-verified:** `hashCatalogProvenance` hashes the two register arrays plus `REQUIRED_SOURCE_CONSTANT_IDS` (`loader.ts:329-335`) and is folded into `hashCatalogBundle` (`:435`); `buildSeasonReport` stores it (`reports.ts:198`) and `writeSeasonReport` re-compares before writing (`:331-335`) (source-verified). Fix is valid and depends on the CPR-01 mapping.

---

## CPR-04 - Medium - Publication never consults catalog provenance

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`; `src/farmbench/season/reports.ts#writeSeasonReport`; `src/farmbench/season/cli.ts`
- **Why:** the publish gate evaluates V1-V13 evidence and completeness only; it never reads
  the catalog bundle or its provenance. The season CLI builds the report with no validity
  argument and calls `writeSeasonReport(reportPath, report)`
  (`season/cli.ts:245-275`), so the `validity !== undefined && !publishable` branch at
  `reports.ts:322` is skipped. The only provenance check that fires is the equality check at
  `reports.ts:331`, which passes for an untagged constant because the register did not change.
- **Exact fix:** make `writeSeasonReport` require a `ValidityReleaseReport` (or evaluate one
  itself) before writing a report that is destined for publication; keep an explicit
  `draft: true` option for non-publishable artifacts. Add the catalog provenance hash to the
  publication gate's mandatory evidence so `evaluatePublicationGate` fails when it is absent
  or stale.
- **Positive regression:** a fully evidenced, untagged-free season writes its report.
- **Negative regression:** call `writeSeasonReport` without validity and it throws; supply an
  untagged constant and the gate blocks.
- **Re-verified:** `writeSeasonReport(path, report, release?)` checks validity only when `release ?? report.validity` is defined (`reports.ts:316-335`), and `season/cli.ts:275` passes neither (source-verified). Fix is valid.
- **Cross-report collision:** F16-1 in `errata-rerun-and-retention` also proposes calling `assertReplacementChain` from `writeSeasonReport`. Land one signature change that accepts both an optional `ValidityReleaseReport` and an optional `EvidenceIndex` (plus `draft: true`), rather than two incompatible edits to the same function.

---

## CPR-05 - Low - Per-constant tagging status is hidden by default

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/catalog/evidence-status.ts#provenanceGapReport`
- **Why:** `get_observation` always returns `evidenceStatusSummary` but returns
  `provenanceGapReport` only when `includeProvenanceGapReport === true`
  (`tools/registry/observe.ts:322-346`). The agent has no per-constant view of which value it
  is about to trade on is provisional.
- **Exact fix:** include `provenanceGapReport` by default (or add a dedicated
  `get_provenance_status` read tool that accepts a constant id and returns its register row,
  confidence, owner and limitation).
- **Positive regression:** `get_observation` with no args reports the gap list.
- **Negative regression:** a constant id absent from both registers reports `untracked`
  rather than silently returning nothing.
- **Re-verified:** `observeToolEntries` includes `evidenceStatusSummary` unconditionally and `provenanceGapReport` only when `includeProvenanceGapReport === true` (`tools/registry/observe.ts:322-346`) (source-verified). Fix is valid, but note NEW-01: `evidenceStatusFor` currently calls an unknown constant `'provisional'`, so the proposed `untracked` branch must be added to the classifier, not just the tool.

## NEW-01 - Low - An unknown constant is classified as `'provisional'`, not `untracked`

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/catalog/evidence-status.ts#evidenceStatusFor` (`:50-52`)
- **Why:** `evidenceStatusFor(constantId)` returns `'provisional'` when the id is absent from `SOURCE_REGISTER`. That conflates "there is a provisional estimate" with "this constant is entirely untagged", so any per-constant provenance view (CPR-05's proposed tool) would report an untagged constant as provisional and never expose the truth. Today the branch is latent because `evidenceStatusReport`/`provenanceGapReport` only iterate `SOURCE_REGISTER` rows (`:74-107`).
- **Exact fix:** add `'untracked'` to `EvidenceStatus` and return it for a missing source record; keep `'provisional'` for rows with a provisional estimate or low-confidence/unbacked source. Update `byStatus` and the observation schema.
- **Positive regression:** a constant with a low-confidence source row still reports `'provisional'`.
- **Negative regression:** a constant id in neither register reports `'untracked'` and is listed by `provenanceGapReport`.

## Enhancement pass summary

| Finding | Original | Disposition | Enhanced |
| --- | --- | --- | --- |
| CPR-01 | High | Confirmed | High |
| CPR-02 | Medium | Confirmed | Medium |
| CPR-03 | Medium | Confirmed | Medium |
| CPR-04 | Medium | Confirmed | Medium |
| CPR-05 | Low | Confirmed | Low |
| NEW-01 | - | New | Low |

Counts: confirmed 5, corrected 0, invalidated 0, new 1, superseded 0. All are `source-verified`; no runtime was re-probed. Verdict stays **Partially functional**.
