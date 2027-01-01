# Verification

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree. Static source
verification only — no fixed-seed dispatcher probe was executed in this pass.

## Method

1. Every `src/...ts#symbol` anchor named by the prompt was checked for file presence,
   exported declaration, and occurrence count across `src/`.
2. Every modified symbol from the prompt's "post-remediation" notes was re-checked at its
   current owner file.
3. Every named `lat.md` document was read; the `lat.md/tests/**` and `lat.md/.cache/**`
   subtrees and `plans/` / `deferred/` were excluded as instructed.
4. No source, test, catalog, config or documentation file was modified.

## Prompt source-symbol anchors

The 53 prompt anchors and the 5 post-remediation symbols resolve to an exported
declaration. Reference counts are occurrences in `src/` (declaration included). A
`refs=1` row has no live caller.

| Anchor | File | Exported | Refs |
|---|---|---|---|
| `tools/registry/compliance.ts#complianceToolEntries` | yes | yes | 3 |
| `tools/registry/manure-storage.ts#manureStorageToolEntries` | yes | yes | 3 |
| `tools/registry/manure.ts#manureToolEntries` | yes | yes | 3 |
| `tools/registry/soil-amendments.ts#soilAmendmentToolEntries` | yes | yes | 3 |
| `tools/registry/observe.ts#observeToolEntries` | yes | yes | 5 |
| `engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD` | yes | yes | 5 |
| `engine/manure-management.ts#manureManagementStatus` | yes | yes | 8 |
| `engine/manure-management.ts#manureManagementAnnualFeeCents` | yes | yes | 2 |
| `engine/manure-management.ts#MMP_INITIAL_FILING_FEE_CENTS` | yes | yes | 5 |
| `engine/manure-management.ts#MMP_ANNUAL_FEE_MIN_CENTS` | yes | yes | 7 |
| `engine/manure-management.ts#MMP_ANNUAL_FEE_CAP_CENTS` | yes | yes | 7 |
| `engine/manure-management.ts#manureManagementAnnualFeeDueYears` | yes | yes | 2 |
| `engine/manure-management.ts#MMP_CALIBRATED_FRAMEWORK` | yes | yes | 15 |
| `engine/manure-management.ts#mmpConstructionPermitFeeCents` | yes | yes | 2 |
| `engine/manure-management.ts#mmpSoilSamplesRequired` | yes | yes | 2 |
| `engine/manure-management.ts#mmpAnniversaryMonthDue` | yes | yes | 2 |
| `engine/manure-management.ts#syntheticNmpThresholdEnforcementStatus` | yes | yes | 2 |
| `engine/manure-management.ts#mmpCadenceStatus` | yes | yes | 2 |
| `engine/manure-management.ts#MmpCadenceStatus` | yes | yes | 2 |
| `engine/manure-application.ts#calculateManureNutrients` | yes | yes | 7 |
| `engine/manure-application.ts#MANURE_PROFILE_BANDS` | yes | yes | 2 |
| `engine/manure-application.ts#validateManureProfile` | yes | yes | 4 |
| `engine/manure-application.ts#validateManureApplicationRecordUnits` | yes | yes | 3 |
| `engine/manure-application.ts#manureSetbackCheck` | yes | yes | 10 |
| `engine/manure-application.ts#MANURE_SETBACK_M` | yes | yes | 9 |
| `engine/manure-application.ts#manureSetbackMetres` | yes | yes | 4 |
| `engine/manure-application.ts#manureVolatilizationLossFraction` | yes | yes | 2 |
| `engine/manure-application.ts#manureWinterSpreadAssessment` | yes | yes | 6 |
| `engine/manure-application.ts#isWithinProvisionalWinterManureBan` | yes | yes | 11 |
| `engine/manure-application.ts#manureIncorporationTiming` | yes | yes | 5 |
| `engine/manure-storage.ts#registerManureFacility` | yes | yes | 3 |
| `engine/manure-storage.ts#dailyManureKg` | yes | yes | 4 |
| `engine/manure-storage.ts#advanceManureStorageNight` | yes | yes | 3 |
| `engine/manure-storage.ts#haulManure` | yes | yes | 4 |
| `engine/manure-storage.ts#buildCompostPile` | yes | yes | 3 |
| `engine/manure-storage.ts#turnCompost` | yes | yes | 3 |
| `engine/manure-storage.ts#applyFinishedCompost` | yes | yes | 3 |
| `engine/manure-storage.ts#manureAlerts` | yes | yes | 5 |
| `engine/soil-amendments.ts#applySoilAmendment` | yes | yes | 5 |
| `engine/compliance.ts#sweepMmpDeadlines` | yes | yes | 3 |
| `engine/compliance.ts#MMP_LATE_PENALTY_PCT` | yes | yes | 4 |
| `engine/compliance.ts#MMP_LATE_PENALTY_CAP_CENTS` | yes | yes | 4 |
| `engine/compliance.ts#recordConstructionReview` | yes | yes | 5 |
| `engine/compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD` | yes | yes | **1** |
| `engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | 3 |
| `engine/finance-system.ts#createFinanceSystem` | yes | yes | 8 |
| `engine/observe.ts#buildObservation` | yes | yes | 43 |
| `engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | 11 |
| `engine/observe-alerts.ts#namedDeadlines` | yes | yes | 4 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | 517 |
| `engine/scoring.ts#computeNav` | yes | yes | 45 |
| `engine/state/invariants-extra.ts#assertManureStorageState` | yes | yes | 3 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 32 |

### Post-remediation symbols

| Anchor | File | Exported | Refs | Note |
|---|---|---|---|---|
| `manure-management.ts#mmpCadenceStatus` | yes | yes | 2 | called from `manureManagementStatus` |
| `manure-management.ts#MmpCadenceStatus` | yes | yes | 2 | type surface |
| `manure-management.ts#manureStorageAnimalUnits` | yes | yes | 2 | consumed by `manureManagementStatus` and `applyFinishedCompost` |
| `manure-storage.ts#mmpCadenceView` | yes | yes | 3 | `manage_manure status`, `manureAlerts`, `manureReadinessObservation` |
| `manure-storage.ts#manureOverflowMarks` (state field) | yes | yes | 4 | MF-04 guard present |

### Zero-caller / drift anchors

| Anchor | Refs | Assessment |
|---|---|---|
| `engine/compliance.ts#CONSTRUCTION_REVIEW_AU_THRESHOLD` | 1 | declared only; `mmpConstructionPermitRequired` reads the duplicate literal in `MMP_CALIBRATED_FRAMEWORK.constructionPermitAuThreshold` → F-14 |

## Source files cited

All present: `compliance.ts`, `compliance-system.ts`, `finance-system.ts`,
`finance/lending-night.ts`, `ledger.ts`, `manure-application.ts`, `manure-management.ts`,
`manure-storage.ts`, `observe-alerts.ts`, `observe.ts`, `observe-views.ts`, `scoring.ts`,
`scoring-nav-helpers.ts`, `soil-amendments.ts`, `state/invariants-extra.ts`,
`state/invariants.ts`, `state/manure-invariants.ts`, `active-domains.ts`, `scenario.ts`,
`run-config.ts`, `calibrated-livestock.ts`, `housing-grazing.ts`, `freight.ts`,
`livestock.ts`, `livestock-tick.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`,
`tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`,
`tools/registry/compliance.ts`, `tools/registry/manure-storage.ts`,
`tools/registry/manure.ts`, `tools/registry/soil-amendments.ts`,
`tools/registry/observe.ts`, `tools/registry/observability.ts`,
`tools/registry/infrastructure.ts`, `catalog/data/products/soil_amendment.json`,
`catalog/data/animals/animals.json`, `catalog/data/parcels.json`.

## `lat.md` references read

All resolved: `lat.md/environmental-systems.md`, `compliance-trade.md`, `crops.md`,
`livestock-systems.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`,
`tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md`,
plus root `README.md` and `CHANGELOG.md`.

## Runtime status

- Fixed-seed dispatcher probe: **not run** (no operator authorization in this pass).
- Every `runtime-probed` claim is therefore absent; all findings are `source-verified`.
- Proposed probe (when authorized): `--seed 1`, ruleset `realism_v1`, `standard` config,
  365-day horizon; drive `get_mmp_status` → `file_report mmp_initial` / construction
  review → `manage_manure register/status` → `apply_manure` → `manage_manure
  pile/turn/apply` → `haul/sell` across the Night `finance` system; then repeat on a
  year-boundary run to exercise `sweepMmpDeadlines`.

## Summary

- Anchors checked: 53 prompt anchors + 5 post-remediation symbols; 0 missing.
- Zero-caller anchors: 1 (`CONSTRUCTION_REVIEW_AU_THRESHOLD`).
- `lat.md` references unresolved: 0.
- Source files edited by this audit: 0.

## Post-remediation verification (2026-12-31)

Commands were run narrow and with a 180-second timeout.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/v6-manure-nutrient-plan-farmer.test.ts` | **PASS** — 15 pass, 0 fail (62 expect) |
| `timeout 180 bun test tests/unit/engine/enh-slice-04.test.ts` | **PASS** — 8 pass, 0 fail (35 expect) |
| `timeout 180 bun test tests/unit/r49c-agent3-mmp-fee-quote.test.ts tests/unit/runner/nmp-compliance.test.ts` | **PASS** — 10 pass, 0 fail (64 expect) |
| `timeout 180 bunx biome check <touched source + test files>` | **PASS** — 0 errors, 15 pre-existing `noShadow` warnings |
| `timeout 180 bun test tests/unit/manure-fixes-settlement.test.ts` | 3 pass, 2 fail — unrelated pre-existing failures from shared concurrent edits (`sell_bulk_lot` rejects `inventoryLotId` at schema; mass-ledger fixture lacks ledger) |
| `timeout 180 bun test tests/unit/manure-fixes-gates.test.ts` | 3 pass, 2 fail — unrelated pre-existing livestock housing-cap invariant (`head 100 > cap 40`) |
| `timeout 180 bun test tests/unit/manure-weather-readiness.test.ts` | 6 pass, 1 fail — same unrelated housing-cap fixture |

The new test file `tests/unit/v6-manure-nutrient-plan-farmer.test.ts` covers F-01
through F-14 (positive and negative cases): grace-window status, unfiled initial
MMP penalty and no-op below threshold, disposal clearing overflow marks, tiny-pit
AU conversion, compost zero N-credit override, caller `daysLate` rejection,
snake_case alias parity, named MMP/construction deadlines, single construction
threshold, plus the previously repaired F-02/F-03/F-06/F-09/F-10 gates.

Additional source fix beyond the original list: `scenario.ts#buildStartingState`
now always applies `parcelSetbackDistances(lease.features)` so the default opening
`F-001` field carries its derived distances (the previous code only applied them
when explicit `setbackDistances` options were passed).

