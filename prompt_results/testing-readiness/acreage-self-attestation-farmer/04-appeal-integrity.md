# Appeal integrity

Design: `lat.md/information-programs.md#Insurance` - a denied crop claim can be appealed
through `insuranceAppealDecision`, which applies a 60-day evidence window with outcomes
`not_denied`, `late`, `insufficient_evidence` and `accepted`; an accepted appeal pays
the denied amount. Caller amount/date/evidence overrides must be ignored.

## Source evidence

- `insuranceAppealDecision` (`src/farmbench/engine/insurance-engine.ts:803-853`) is a
  pure function: it rejects `not_denied`, then late (`appealDay > lossDay + window`),
  then incomplete evidence, and pays exactly `deniedCents`.
- The tool (`src/farmbench/tools/registry/insurance.ts:944-1080`) resolves the denial
  from persisted notices via `findInsuranceClaimDenial`
  (`insurance-engine.ts:941-...`); a caller `claimId` can only narrow to an existing
  denial, never mint one.
- `evidenceComplete` is `claimDocumentsFiledForCrop(state, denial.yearIndex, crop)`,
  not a caller flag. `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`,
  `yearIndex`, `windowDays` are all echoed in `ignoredArgs` when supplied
  (`insurance.ts:1030-1039`).
- A second appeal is refused by `insuranceAppealAlreadyGranted`
  (`insurance.ts:996-1007`), and a granted appeal posts a balanced ledger entry
  (`insurance.ts:1052+`).

## Result

PASS. The denial amount, dates and evidence are state-derived; caller values are
ignored and reported. No finding.
