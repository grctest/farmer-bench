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
