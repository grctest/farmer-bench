# Acreage-report and spot-check farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` on 2026-12-13.
No dispatcher probe was authorized; runtime behavior is **not re-probed**.
Claims are **source-verified** unless labelled otherwise.

## Verdict

**Overall: Partially functional.**

- **Technical support: partially functional.** Filing, deadline checks,
  spot checks, payment settlement, stacking and document markers exist, but
  two FSA deadline authorities contradict each other, caller-listed documents
  can close the payment gate, and the spot check falls back to base acres.
- **Economic result: not established.** No fixed-seed season was run.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon -
recorded; runtime not re-probed.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-acreage-reports.md](02-acreage-reports.md) | 2. Acreage reports |
| [03-spot-checks.md](03-spot-checks.md) | 3. Spot checks |
| [04-document-closure.md](04-document-closure.md) | 4. Document closure |
| [05-stacking.md](05-stacking.md) | 5. Stacking |
| [06-receivables.md](06-receivables.md) | 6. Receivables |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | all |
| [verification.md](verification.md) | method and limits |

## Headline findings

- **High AC-01** (prior A-01, still open) - the day-30 `FSA_ENROLMENT_DEADLINE_DAY`
  is both published and enforced by `fsaEligibility`, while the Sep 16-Dec 11
  signup window is used for elections and `fsaElectionDayFor` rewrites a
  signup-window election day to 30 (`programs.ts:122-185, 336-341`).
- **High AC-02** - `close_program_documents` accepts caller-listed document
  ids as filed evidence (only acreage report and crop proof-loss get state
  checks), then writes filed/closed markers that release the FSA payment
  (`tools/registry/programs.ts:1845-1895`; `programs.ts:1588-1604`).
- **Medium AC-03** - the spot check's planted evidence falls back to base
  acres, so a filed report equal to base acres passes with nothing planted
  and the payment still posts (`programs.ts:1138-1169, 1528-1565`).
- **Medium AC-04** - zone-planted fields count the whole field acreage as
  planted evidence (`programs.ts:1147-1161`).
- **Medium AC-05** - the FSA receivable haircut is quoted by
  `get_fsa_payment` but carried by no NAV bucket (`programs.ts:429-460`;
  `tools/registry/finance.ts:1727`).
