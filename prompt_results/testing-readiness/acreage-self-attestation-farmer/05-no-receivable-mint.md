# No receivable mint

Design: `lat.md/scoring.md#Rankability and validity gates` and
`lat.md/information-programs.md#Programs` - a caller assertion cannot set a premium,
indemnity or program payment; settlement derives amounts from state.

## Source evidence

FSA and disaster paths are state-bound:

- `postFsaArcPlc` (`src/farmbench/engine/programs.ts:1515-1744`) rechecks election,
  report, AGI/base/conservation eligibility, spot check, document closure and once
  markers before posting cash.
- `apply_grant` disaster definitions (`src/farmbench/tools/registry/programs.ts:562-760`)
  pass acreage-report and insurance-enrollment presence from state into
  `evaluateExtendedProgram` (`programs.ts:557-652`), which rejects
  `DISASTER_PREREQUISITE_MISSING` without both.
- `claim_disaster_aid` (`src/farmbench/tools/registry/disaster-aid.ts:90-260`) prefers
  the persisted `aidFilingFor` event/loss/acres/documents and echoes caller
  `filedDocuments`, `reportedDay`, `lossDay` and `acres` as ignored.

But the cost-share branch is not state-bound:

- `apply_grant` with a cost-share program reads `acres` from the caller
  (`programs.ts:780-785`) and, for CSP, `eligibleCostCents` defaults to
  `acres * rateCentsPerAcre` (`programs.ts:978-985`). CSP has
  `requiresApprovalBeforePractice: false` and no required documents
  (`programs.ts:158-170`).
- On `OK` it posts a real ledger entry - receivables debit / gov_payments credit - and
  schedules a `grant_payment` (`programs.ts:1051-1107`).

## Runtime probe (seed 1, play CLI)

`apply_grant {"programId":"csp","acres":100}` returned
`status: approved`, `paymentCents: 120000`, `dueDay: 61`, `eligibleCostCents: 300000`,
`costSharePct: 40`, `rateCentsPerAcre: 3000` - with no field, practice, cost record or
approval in state. The pool (3,000,000 c) caps a single claim at that amount.

## Result

FINDING AP-1 (High): a program receivable is minted from caller-attested acres on the
CSP path. The FSA and event-linked disaster paths hold.
