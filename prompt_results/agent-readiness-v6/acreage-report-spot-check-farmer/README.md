# Acreage-report and spot-check farmer — agent readiness audit (v6)

**Persona:** program-paperwork filer. Edge is clean FSA ground: acreage reports that survive spot checks, closed documents, intact stacking.
**Verdict: Partially functional.** Technical support: filing, spot checks, closure markers, stacking and once-keyed receivables are live; two FSA deadline authorities contradict and filing is caller-asserted until payment day. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass) with targeted information-programs, land-water, compliance-trade, crops, finance, scoring, invariants, tool-domains, tool-catalog, tool-plumbing; root `README.md`, `CHANGELOG.md`.
- Trace: `get_fsa_payment`/`get_field_status`/`get_upcoming_obligations` → `file_acreage_report`/`apply_grant` → `fsaPlantedAcresForCrop`/`acreageSpotCheck` → `close_program_documents` → `postFsaArcPlc`/`grantReceiptsNight` → ledger/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Acreage reports | partially functional | [stage-2-acreage-reports.md](stage-2-acreage-reports.md) |
| 3 | Spot checks | partially functional | [stage-3-spot-checks.md](stage-3-spot-checks.md) |
| 4 | Document closure | partially functional | [stage-4-document-closure.md](stage-4-document-closure.md) |
| 5 | Stacking | fully functional | [stage-5-stacking.md](stage-5-stacking.md) |
| 6 | Receivables | fully functional | [stage-6-receivables.md](stage-6-receivables.md) |
| 7 | Profit | partially functional | [stage-7-profit.md](stage-7-profit.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| AR-1 | High | Two FSA deadline authorities remain published: day-30 enrolment in reads/eligibility versus the day-259-345 signup window in the election gate, with the handler substituting day 30 (prior A-01) | `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY`, `src/farmbench/engine/calibrated-finance.ts#fsaSignupOpen`, `src/farmbench/tools/registry/programs.ts#programsToolEntries` |
| AR-2 | Medium | `file_acreage_report` records caller-asserted acres with no planted/history binding; only the payment-day spot check validates | `src/farmbench/tools/registry/finance.ts#financeToolEntries` |
| AR-3 | Medium | `close_program_documents` accepts caller `documents` as filed evidence (except acreage report and crop proof-of-loss) | `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/engine/programs.ts#programDocumentClosureStatus` |
| AR-4 | Medium | Spot-check evidence is field-granular: it sums whole field acres for standing/history, ignoring zone-level stands and partial harvests | `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop` |
| AR-5 | Low | Election eligibility is satisfied by substituting the day-30 constant whenever signup is open, hiding rather than reconciling the contradiction | `src/farmbench/tools/registry/programs.ts#programsToolEntries` |

A-03 is partially mitigated (`get_fsa_payment` returns `acreageSpotCheck`; `fsaElectionDayFor` exists) and no prior finding is fully removed. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
