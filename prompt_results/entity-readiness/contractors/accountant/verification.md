# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence class: **source-verified**. No runtime probe was executed, so no
`runtime-probed` claim is made; committed test files are context only.

## Setup

| Field | Value |
|---|---|
| Seed | `accountant-audit-seed` (reasoning only) |
| Ruleset | `realism_v1` |
| Opening scenario | `buildStartingState(loadCatalogBundle())` (10,000,000¢, day 1 morning) |
| Horizon | 365 days / 1,460 ticks / 4 phases per day, year 0 |
| Method | static trace of registry → dispatch → engine → Night → observation → ledger/NAV → invariants |

## Source symbols traced

| Symbol | File | Exported | Live caller | Evidence |
|---|---|---|---|---|
| `SPECIALISTS` | `src/farmbench/engine/consultation.ts:42` | yes | `requestConsultation`, `advanceConsultationNight`, status/export | source-verified |
| `SPECIALIST_TOPICS` | `src/farmbench/engine/consultation.ts:174` | yes | `requestConsultation`, status export | source-verified |
| `requestConsultation` | `src/farmbench/engine/consultation.ts:375` | yes | `consultationToolEntries` request, `consult_union_rep` | source-verified |
| `advanceConsultationNight` | `src/farmbench/engine/consultation.ts:629` | yes | `createFinanceSystem` (night-gated) | source-verified |
| `cancelConsultation` | `src/farmbench/engine/consultation.ts:1710` | yes | `consultationToolEntries` cancel | source-verified |
| `consultationAlerts` | `src/farmbench/engine/consultation.ts:1605` | yes | `buildObservationTail` | source-verified |
| `resolveProjectionArtifact` | `src/farmbench/engine/consultation.ts:1892` | yes | `file_lender_package` handler | source-verified |
| `verifiedProjectionDocumentKeys` | `src/farmbench/engine/consultation.ts:1871` | yes | **none in `src/`** (tests only; ACC-08) | source-verified |
| `consultationToolEntries` | `src/farmbench/tools/registry/consultation.ts:59` | yes | `TOOL_REGISTRY` | source-verified |
| `consultationAliasToolEntries` | `src/farmbench/tools/registry/consultation.ts:497` | yes | `ALIAS_TOOL_ENTRIES` | source-verified |
| `exportToolSchemas` | `src/farmbench/tools/registry.ts:1208` | yes | public API | source-verified |
| `providerVisibleTools` | `src/farmbench/tools/registry.ts:1006` | yes | schema export, admission | source-verified |
| `availableToolsForState` | `src/farmbench/tools/registry.ts:1092` | yes | dispatcher / prompt | source-verified |
| `lenderPackageStatus` | `src/farmbench/engine/lender.ts:120` | yes | lender readout / rollover | source-verified |
| `lenderReviewWindowOpen` | `src/farmbench/engine/lender.ts:131` | yes | `file_lender_package`, `rolloverOperatingLine` | source-verified |
| `lenderFiledDocuments` | `src/farmbench/engine/lender.ts:632` | yes | `file_lender_package`, `rolloverOperatingLine` | source-verified |
| `postLedgerEntry` | `src/farmbench/engine/ledger.ts:150` | yes | `requestConsultation`, `cancelConsultation` | source-verified |
| `scoreFarmRun` | `src/farmbench/engine/scoring.ts:1408` | yes | runner scoring | source-verified |
| `computeNav` | `src/farmbench/engine/scoring.ts:1141` | yes | `scoreFarmRun`, observation | source-verified |
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | yes | provider loop | source-verified |
| `runTick` | `src/farmbench/engine/tick.ts:83` | yes | phase runner | source-verified |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts:256` | yes | `runTick` | source-verified |
| `assertConsultationState` | `src/farmbench/engine/state/invariants-extra.ts:1786` | yes | invariants hub | source-verified |
| `applyTaxElection` | `src/farmbench/engine/tax.ts:305` | yes | `set_tax_election` | source-verified |
| `TAX_ELECTION_PREFIX` | `src/farmbench/engine/tax.ts:41` | yes | tax election read/write | source-verified |
| `TAX_FILED_PREFIX` | `src/farmbench/engine/tax.ts:770` | yes | `file_tax_return`, audit, extension, penalty | source-verified |
| `REPUTATION_TRUSTED_MIN_SCORE` | `src/farmbench/engine/reputation.ts:90` | yes | standing band helper (out of accountant scope) | source-verified |

## Source files cited and present

- `src/farmbench/engine/consultation.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/tax.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/consultation.ts`
- `src/farmbench/tools/registry/finance-credit.ts`
- `src/farmbench/tools/registry/finance-tax.ts`
- `src/farmbench/tools/registry/finance.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`

## lat.md references read

- `lat.md/providers.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/information-programs.md`
- `lat.md/compliance-trade.md`
- `lat.md/scheduler.md`
- `lat.md/scoring.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-domains.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/lat.md` (index)
- `README.md`, `CHANGELOG.md`

## Checks run

| Check | Result | Evidence |
|---|---|---|
| Accountant defined with 20,000¢ / 5d / 0.88 / 0.02 / no conflict / finance topic | pass | `consultation.ts#SPECIALISTS`, `#SPECIALIST_TOPICS` |
| Provider-visible consultation tool exported once as `manage_consultation` plus `request_consultation` alias | pass (alias is a provider-visible second name, not a shadow of another specialist) | `registry.ts#providerVisibleTools`, `#exportToolSchemas`, `registry/consultation.ts` |
| Request path validates specialist/topic/brief, charges once, rejects duplicate/cap/insufficient cash | pass | `consultation.ts#requestConsultation` |
| Reply resolves only at/after arrival through Night | pass | `finance-system.ts#createFinanceSystem`, `consultation.ts#advanceConsultationNight` |
| Accuracy/bias draw lowers quality and gates the lender projection | pass | `consultation.ts#advanceConsultationNight`, `#resolveProjectionArtifact` |
| Projection consumed by `file_lender_package` and package completeness | pass | `finance-credit.ts` `file_lender_package`, `lender.ts#lenderPackageStatus` |
| Freshness of advice enforced at lender gate | **fail** (ACC-03) | `consultation.ts#resolveProjectionArtifact` omits `consultationIsFresh` |
| Tax deliverable does not bypass tax authorities | **fail** (ACC-01/02) | `consultation.ts#advanceConsultationNight` writes `TAX_FILED_PREFIX`/`TAX_ELECTION_PREFIX` into `programsState.applications` |
| Fee debited in `professional_fees` once, cash/NAV updated | pass | `consultation.ts#requestConsultation`, `ledger.ts#postLedgerEntry`, `scoring.ts#collectRawSums` |
| No accountant reputation change | pass (standing-neutral by absence) | `consultation.ts` only adjusts vet/agronomist/nutritionist |
| Invariants cover consultation seam and ledger balance | pass | `invariants.ts#assertStateInvariants` chain |
| Fixed-seed 365-day run reaches terminal state | not verified (no runtime probe) | — |

## Evidence limitation

Source-only. No `runtime-probed` claim is made. Committed artifact
`tests/unit/entity-readiness/contractors-accountant.test.ts` supports the
intended shape but does not prove today's dispatcher behaviour, and it does
not exercise the tax-deliverable markers (ACC-01/02) or freshness (ACC-03).

---

## Implementation re-verification (2026-12-31)

The source-trace tables above are the 2026-12-28 audit snapshot. All findings
ACC-01..ACC-11 are now implemented and re-checked with targeted commands
below. No full test suite, benchmark, or 365-day sweep was run.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-accountant.test.ts` | **25 pass, 0 fail** (120 expects); includes new ACC-01..ACC-11 regression tests |
| `bun test tests/unit/engine/consultation-paid-readiness.test.ts` | **6 pass, 0 fail** |
| `bun test tests/unit/engine/consultation-budget-scope.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/engine/consultation.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/v3-finance-wiring.test.ts` | **15 pass, 0 fail** |
| `bun test tests/unit/engine/period-close-watermark.test.ts` | **6 pass, 0 fail** (covers PERIOD_CLOSED domain classification) |
| `bun test tests/unit/contractfixes-consultation.test.ts` | **4 pass, 1 fail** — unrelated pre-existing nutritionist `SECOND_OPINION_REQUIRED` at line 187; the accountant case passes |
| `bunx biome check src/farmbench/engine/consultation.ts src/farmbench/engine/state/invariants-extra.ts tests/unit/entity-readiness/contractors-accountant.test.ts` | **0 errors**, 7 warnings (non-null assertions in test code) |
| scoped `tsc --ignoreConfig --noEmit` on the two changed src files and the test file | **exit 0** |
| `lat check` (not required; no `lat.md` changed) | pre-existing repo-wide 273 errors; not touched |

### Current finding status

| Finding | Status | Verification |
|---|---|---|
| ACC-01 | Implemented | `ACC-01` test: no forged `tax_filed:`/`tax_election:` markers, day-300 `file_tax_return` OK and `finance.taxLastFiled` set |
| ACC-02 | Implemented | `ACC-02` test: no zero-basis election deliverable; `set_tax_election` remains usable |
| ACC-03 | Implemented | `ACC-03/ACC-08` test: fresh accepted, day-100 stale rejected by both helpers and `file_lender_package` |
| ACC-04 | Implemented | `ACC-04` test: finance enabling tool is `manage_consultation`/`file_lender_package` only |
| ACC-05 | Implemented | `ACC-05` test: `ConsultationDeliverable.projection` persisted and returned by status |
| ACC-06 | Implemented | `ACC-06` test: cleared second opinion upgrades low-quality reply; uncleared stays inadmissible; low-quality re-ask allowed |
| ACC-07 | Implemented | `ACC-07` test: preview applies state prepayment (50,000¢) not `min(income, deductions)` |
| ACC-08 | Implemented | `verifiedProjectionDocumentKeys` freshness/year aware; `finance.ts` lender readout and `resolveProjectionArtifact` agree (tested) |
| ACC-09 | Implemented | `ACC-09` test: `INSUFFICIENT_FUNDS` carries `requiredCents: 20000` + `enablingTool: 'borrow_operating_line'` |
| ACC-10 | Implemented | `ACC-10` test: malformed `taxDeliverables` key/quality throw `TypeError` |
| ACC-11 | Implemented (already fixed in source) | `ACC-11` test: closed ledger throws `PeriodClosedError` classified non-harness `PERIOD_CLOSED` |

### Environment note

`bun test tests/unit/contractfixes-consultation.test.ts` reports one unrelated
pre-existing failure in the nutritionist ration test that existed before this
accountant work; it is outside the accountant scope and was not modified.
