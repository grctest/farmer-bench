# Verification - FSA ARC/PLC (`arc_plc`)

How this audit was produced, what was and was not executed, and how each
required stage is covered. No runtime probe was performed.

## Environment

- Workspace: `/workspace/farmer-bench`. The workspace mount was readable
  throughout; no Input/output error (EIO) was encountered on any path used.
- Target folder: `prompt_results/entity-readiness/programs/fsa-arc-plc/`. The
  previous run's files were replaced by this audit.
- Nothing outside the target folder was written; no source, test, catalog,
  configuration or `lat.md/` file was modified.

## Executed

- Static source reads of the files listed in `README.md`.
- Documentation reads: `lat.md/information-programs.md`,
  `lat.md/compliance-trade.md`, `lat.md/finance-night.md`,
  `lat.md/scoring.md`, `lat.md/tool-catalog.md`, plus targeted sections of the
  other non-test `lat.md/` pages relevant to programs, compliance and finance.
- Committed test and catalog data read as artifacts:
  `tests/unit/engine/fsa-arc-plc-night.test.ts` and
  `src/farmbench/catalog/data/crops/{corn,soybean,winter_wheat}.json`.
- Caller searches for every named helper
  (`postFsaArcPlc`, `crpEnrollmentEffects`, `allocateExtendedPrograms`,
  `fsaReceivableValuation`, `fsaEligibility`, `arcPaymentCents`,
  `plcPaymentCents`).

## Not executed

- `bun test`, the full check chain and `lat check` are out of scope for this
  batch (RULES.md).
- No dispatcher probe, no app run, no live model provider.
- The source-derived payment figures in stages 4 and 8 were computed by hand
  from constants and committed catalog prices; they are not runtime results.

## Evidence classes

- **source-verified** - read in the current source tree.
- **committed-artifact** - catalog JSON, committed tests.
- **historical** - prior audit claims, used only as leads.
- **runtime-probed** - none in this audit.
- Every material claim is labelled; no claim asserts that a dispatcher path
  succeeds at runtime.

## Stage coverage

| Prompt stage | Document | Verdict |
|---|---|---|
| 1 Identity and terms | `stage-01-identity-and-terms.md` | present; constants live but not exposed |
| 2 Eligibility and enrolment | `stage-02-eligibility-and-enrolment.md` | present; AGI/base/conservation gates live, payment limit is not an enrolment gate |
| 3 Acreage, deadlines, records | `stage-03-acreage-deadlines-records.md` | present and enforced |
| 4 Payment computation | `stage-04-payment-computation.md` | present; price caller-controlled, cap per crop |
| 5 Night posting and once-only | `stage-05-night-posting-and-once-only.md` | present; double guard, per-crop cap |
| 6 Live path versus advisory | `stage-06-live-path-versus-advisory.md` | `postFsaArcPlc` live; `allocateExtendedPrograms` uncalled; `crpEnrollmentEffects` called by `enroll_crp` |
| 7 Observation and alerts | `stage-07-observation-and-alerts.md` | partial |
| 8 Profit, invariants, repeatability | `stage-08-profit-invariants-repeatability.md` | technically repeatable; economics not established |

## Independent checks performed

- Duplicate registration: `apply_grant`, `get_programs`, `close_program_documents`,
  `record_arc_benchmark`, `file_acreage_report` and `get_fsa_payment` each appear
  exactly once; the registry rejects duplicate names (`registry.ts:855`).
- Schema parity: `apply_grant`'s closed schema admits `programId`, `answers`,
  `filedAcres` and the audited extras; `record_arc_benchmark` admits `price`
  and `yields`.
- Caller-forged values: no tool argument sets the ARC/PLC payment itself; the
  benchmark price is the one caller-controlled economic input (FA-01).
- Units and integers: yields in bu/acre, prices in whole cents, payments
  rounded to integer cents.
- Idempotence: acreage re-filing is idempotent; settlement is guarded by a
  year marker and a ledger once key.
- Phase/horizon boundaries: election day 1-30 (or 259-345 signup), acreage
  day 137, payment Night 215, all inside a 365-day year.

## Overall verdict

**Partially functional.** Technical support is largely present in source with
the defects above; the economic result is not established without a runtime
probe.
