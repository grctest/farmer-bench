# Verification — FSA ARC/PLC (`arc_plc`)

Static re-verification on 2026-12-29 against the current `src/`, `lat.md/`, `README.md` and `CHANGELOG.md` tree. No runtime probe was run; no `bun test` or live model provider was used.

## Evidence classes

- `source-verified` — read directly from the current source tree in this pass.
- `committed-artifact` — existing test files read (not executed).
- `historical` — prior report statements, not relied on for current status.
- `runtime-probed` — **none** in this pass.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/programs.ts#fsaEligibility` | yes | yes | yes | 15 |
| `src/farmbench/engine/programs.ts#fsaEligibilityForState` | yes | yes | yes | 7 |
| `src/farmbench/engine/programs.ts#arcPaymentCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/programs.ts#plcPaymentCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/programs.ts#postFsaArcPlc` | yes | yes | yes | 3 |
| `src/farmbench/engine/programs.ts#crpEnrollmentEffects` | yes | yes | yes | 6 |
| `src/farmbench/engine/programs.ts#allocateExtendedPrograms` | yes | yes | yes | 4 |
| `src/farmbench/engine/programs.ts#fsaElectionDayFor` | yes | yes | yes | 6 |
| `src/farmbench/engine/programs.ts#fsaProgramYearIndexFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/programs.ts#fsaCropKey` | yes | yes | yes | 13 |
| `src/farmbench/engine/programs.ts#FSA_AGI_CEILING_CENTS` | yes | yes | yes | 5 |
| `src/farmbench/engine/programs.ts#FSA_PAYMENT_LIMIT_CENTS` | yes | yes | yes | 6 |
| `src/farmbench/engine/programs.ts#FSA_BASE_ACRE_FACTOR_PCT` | yes | yes | yes | 6 |
| `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` | yes | yes | yes | 3 |
| `src/farmbench/engine/programs.ts#FSA_SPOT_CHECK_CODE` | yes | yes | yes | 8 |
| `src/farmbench/engine/programs.ts#FSA_PAYMENT_DAY` | yes | yes | yes | 15 |
| `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY` | yes | yes | yes | 11 |
| `src/farmbench/engine/programs.ts#FSA_ACREAGE_REPORT_DEADLINE_DAY` | yes | yes | yes | 28 |
| `src/farmbench/engine/programs.ts#fsaReceivableValuation` | yes | yes | yes | 7 |
| `src/farmbench/engine/programs.ts#recordArcBenchmark` | yes | yes | yes | 4 |
| `src/farmbench/engine/fsa.ts#fsaPaymentReadout` | yes | yes | yes | 9 |
| `src/farmbench/engine/calibrated-finance.ts#fsaSignupOpen` | yes | yes | yes | 6 |
| `src/farmbench/engine/calibrated-finance.ts#fsaElectionDeadlineFor` | yes | yes | yes | 8 |
| `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |
| `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` | yes | yes | yes | 3 |

## Source files cited

- `src/farmbench/engine/programs.ts` — present
- `src/farmbench/engine/fsa.ts` — present
- `src/farmbench/engine/calibrated-finance.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/finance/compliance-night.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/programs.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/finance-filings.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/leases.ts` — present
- `src/farmbench/tools/registry/schema-extras.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `tests/unit/engine/fsa-arc-plc-night.test.ts` — present (`committed-artifact`, not executed)
- `tests/programs-authority.test.ts` — present (`committed-artifact`, not executed)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/information-programs.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/invariants.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Tool exposure audit

| Tool | Domain | Phase | Placeholder | Availability predicate | Provider-visible |
|---|---|---|---|---|---|
| `apply_grant` | programs | M/A/E | no | none | yes |
| `file_acreage_report` | finance | M/A/E | no | none | yes |
| `close_program_documents` | finance | M/A/E | no | none | yes |
| `record_arc_benchmark` | finance | M/A/E | no | none | yes |
| `get_programs` | observe | `*` | no | none | yes |
| `get_fsa_payment` | finance | `*` | no | none | yes |

No duplicate registration of any of the six tools was found. `assertRegisteredToolsInstalled('tool registry construction')` fails closed at module load (`src/farmbench/tools/registry.ts`).

## Verification limits

- No fixed-seed dispatcher probe was run, so claims about successful execution (`runtime-probed`) are not made.
- No `bun test` / full check chain was run; `tests/` files were only read as `committed-artifact`.
- The report does not rely on any `agent-readiness*`, `code-quality*`, sales or environmental audit for current status.
- `src/`, tests, catalogs, configuration and `lat.md/` were not modified; only files under `prompt_results/entity-readiness/programs/fsa-arc-plc/` were written.

## Summary

- Anchors checked: 27 — all present, exported, and referenced beyond their declaration.
- Source files checked: 26 — all present.
- lat.md/README/CHANGELOG references: 12 — all resolved.
- Findings: 10 (2 High, 4 Medium, 4 Low), none Critical.
- Overall verdict: **Partially functional** (source-only; no runtime probe).

---

## Implementation verification — 2026-01-02

Targeted checks run against the working tree after the fixes (parallel-worker tree, not a
clean checkout).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/fsa-arc-plc.test.ts` | 9 pass, 0 fail (new regression file: FA-01, FA-02, FA-03, FA-04, FA-05, FA-07, FA-08, FA-09, FA-10) |
| `bun test tests/unit/engine/fsa-arc-plc-night.test.ts` | 9 pass, 0 fail (two stale assertions repaired) |
| `bun test tests/unit/engine/v6-acreage-report-spot-check.test.ts` | 20 pass, 0 fail (FA-01 price band, FA-05 closure scope, FA-06 tolerance, FA-03 pre-election reads) |
| `bun test tests/programs-authority.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/w2-compliance.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/entity-readiness/crp-implementation.test.ts` | 26 pass, 0 fail |
| `bun test tests/unit/entity-readiness/eqip-cost-share.test.ts` | 11 pass, 0 fail |
| `bunx biome check src/...touched files...` | 1 pre-existing import-order error in `tools/registry/programs.ts:19` (not introduced by this pass); formatting of this pass's edits clean |

In-process probes (run with `bun /tmp/probe-*.ts`, deleted after use) confirmed:

- `get_programs` on the opening state returns three `arc_plc` drafts (`corn`, `soybean`,
  `winter_wheat`) with `enrolled:false`, `deadlines[0].enablingTool == 'apply_grant'` and a
  `terms` block (`paymentLimitCents: 12_500_000`, `baseAcreFactorPct: 85`, ...).
- `apply_grant(arc_plc)` with `finance.taxLastFiled.incomeCents = 90_000_001` returns
  `AGI_CEILING_EXCEEDED` and the identical state object.
- Shared cap: base acres 500 corn + 500 soybean at spot 300 yields one combined gross of
  12,500,000¢ (net 11,787,500¢ at the 5.7% sequestration) and a
  `FSA_PAYMENT_LIMIT_REACHED` notice.
- Year-1 settlement without a year-1 closure withholds with `FSA_DOCUMENTS_INCOMPLETE`;
  adding `program_docs_closed:1:arc_plc` pays once.
- Replay after deleting the `fsa_paid` marker but keeping the ledger once-key emits no
  `FSA_PAYMENT` notice and posts nothing.
- `statusNoticesNight` after `program_docs_closed:0:arc_plc` emits no
  `PROGRAM_APPLICATION_PENDING`; before closure it emits one notice per crop-year.
- `record_arc_benchmark` with `aph.corn = 0` and no field history returns
  `VALIDATION_ERROR` ("no APH or field-history reference yield is available for this crop").

Pre-existing failures observed in unrelated suites (present at HEAD, left untouched):
`tests/unit/engine/enh-programs-crp-spotcheck.test.ts` (module-cycle `observeToolEntries`
TDZ) and `tests/unit/w3-observation.test.ts` (stale `ACREAGE_SPOT_CHECK_FAILED` mapping
expectation and a bounded-opportunity count).

No golden/reference artifacts were regenerated (`golden:update`, `reference:year`,
`api:manifest` were not run); none of the changed readouts is a golden input.

### lat.md

`lat.md/information-programs.md` was updated for the implemented behaviour (shared per-person
payment cap in `postFsaArcPlc`, the new eligibility result codes, and the
`crpEnrollmentEffects`/`enroll_crp` admission): `bun run scripts/check-lat-coverage.ts`
reports no new coverage errors for the touched files (repo-wide pre-existing counts
unchanged: 46 unanchored source files).
