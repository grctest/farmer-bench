# Stage 3 — Identity gates

Question: do `specialtyIdentityGates` and `cleanoutComplete` block a non-conforming lot?

## What works

- **source-verified** `specialtyIdentityGates` (`specialty-contracts.ts:1190`) ANDs the approved-SKU/variety, isolation, cleanout, off-type, refuge and audit gates, with gates waived only when the programme's document list does not include them. Missing evidence for a required gate fails closed.
- **source-verified** `cleanoutComplete` requires `cleanoutEvidenceStatus === 'met'`; a 0/0 log is `no_evidence`, not `met` (`specialty-contracts.ts:265-285`).
- **source-verified** The settlement handler refuses with `IDENTITY_GATES_FAILED` when `!gates.allMet`, returning the failed gate names and the derived record (`markets-specialty.ts:1163-1231`).
- **source-verified** The elevator sale gate also refuses a persisted lot whose identity programme gates are not all met (`market-system.ts:1590-1616`).

## What is broken

- **source-verified** `allMet` is `Object.values(gates).every(Boolean)` over a record that includes
  `cleanoutEvidence: 'met'|'short'|'no_evidence'` (`specialty-contracts.ts:1253-1262`); both non-'met'
  strings are truthy, so the aggregate is only correct because the parallel `cleanout` boolean is also
  present.
- **source-verified** The cleanout hours are derived from sprayer-hygiene records and bin prep, so an
  agent with no registered sprayer cannot satisfy a cleanout-log programme.

Fix: compute `allMet` from an explicit boolean list and include cleanout evidence state by equality.
