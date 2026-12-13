# Stage 6 - Programs and filings

Do program applications, documents, stacking checks, FSA elections and payments,
CRP rental, spot checks and disaster prerequisites reach live Night callers?

**Stage verdict: fully functional with one Low helper gap** (CEO-04).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `apply_grant`, `file_acreage_report`, `close_program_documents` each registered once (`src/farmbench/tools/registry/programs.ts#programsToolEntries`) | source-verified | pass |
| Reachable - documents | an application with missing documents is rejected `MISSING_DOCUMENT` (`programs.ts:575`); closing them is a separate tool | source-verified | pass |
| Reachable - stacking | `PROGRAM_CONFLICT` when another active program conflicts by explicit list or by `programStackingConflict` (`programs.ts:581-584`) | source-verified | pass |
| Reachable - practice timing | `PRACTICE_BEFORE_APPROVAL` when practice started before approval and preapproval is absent (`programs.ts:599`); `PREAPPROVAL_REQUIRED` precedes it | source-verified | pass |
| Reachable - disaster | `DISASTER_PREREQUISITE_MISSING` unless acreage report filed and insurance enrolled (`programs.ts:611`); disaster aid documents are checked in `disaster-aid.ts:414` | source-verified | pass |
| Reachable - deadline | `DEADLINE_PASSED` after the definition deadline; FSA acreage report deadline is day 137 (`FSA_ACREAGE_REPORT_DEADLINE_DAY`) | source-verified | pass |
| Executed - decision | `evaluateExtendedProgram` (`programs.ts:530`) rejects invalid application days, caller cost (`CALLER_COST_REJECTED`), negative acres/cost, conflicts and prerequisites before paying | source-verified | pass |
| Effective - FSA election | `fsaElectionDayFor` selects the election day per crop year (`programs.ts:1043`, `fsa.ts:89`, `registry/programs.ts:1227`) and `fsaEligibility` applies election, acreage day, base acres, AGI and conservation gates | source-verified | pass |
| Effective - payment day | FSA payment day 215 (`FSA_PAYMENT_DAY`); `postFsaArcPlc` is called by `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:132`) | source-verified | pass |
| Effective - CRP | `crpEnrollmentEffects` is applied by the leases tool (`src/farmbench/tools/registry/leases.ts:2267`) and CRP rental is paid by `crpRentalNight` (`src/farmbench/engine/finance-system.ts:189`) | source-verified | pass |
| Effective - spot checks | FSA spot-check markers are read by `fsaEligibilityForState`/acreage helpers and can fail eligibility | source-verified | pass |
| Observable / recoverable | every rejection carries its code and missing documents; obligations appear in `get_upcoming_obligations` | source-verified | pass |
| Settled / durable | Night sweeps post payments/penalties once (`settlementSweepsNight`); receivables and funds persist in `programsState` | source-verified | pass |
| Allocation helper | `allocateExtendedPrograms` (`programs.ts:646`) is exported by the public barrels only; no Night or tool caller exists in `src` or `tests` | source-verified | **gap - CEO-04** |
| Invariants | program funds/applications bounded in state invariants | source-verified | pass |

## Trace

- Public tools: `apply_grant`, `file_acreage_report`, `close_program_documents`.
- Engine: `evaluateExtendedProgram`, `fsaEligibility`, `programStackingConflict`,
  `postFsaArcPlc`, `crpEnrollmentEffects`, `crpRentalNight`, `allocateExtendedPrograms`
  (`src/farmbench/engine/programs.ts`).
- Scheduler/Night: `settlementSweepsNight` (`lending-night.ts:132`), CRP rental
  (`finance-system.ts:189`).
- Persisted state: `programsState.applications/funds`, `programs.baseAcres`,
  `finance` receivables.
- Ledger/NAV: government payments to cash/receivables; program costs to expense.

## CEO-04 (Low) summary

`allocateExtendedPrograms` is dead code in-repo (public barrel export only). Either
wire it into the Night settlement or mark it scripted-API-only. See
`findings-and-fixes.md#CEO-04`.
