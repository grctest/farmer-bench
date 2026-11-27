# Stage 6 — Programs and filings

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `apply_grant`, `file_acreage_report`, `close_program_documents` (`finance.ts`, `programs.ts`) — one entry each (source-verified) |
| Reachable | Pass | Program ids, signup windows, FSA election and acreage-report prerequisites (source-verified) |
| Executed | Pass | `postFsaArcPlc` live at `finance/lending-night.ts:127`; `allocateExtendedPrograms`/`crpEnrollmentEffects` in `programs.ts` (source-verified) |
| Effective | Pass | `fsaEligibility`, `programStackingConflict`, spot-check day logic (source-verified) |
| Observable/recoverable | Pass | `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING` codes (source-verified) |
| Settled/durable | Pass | `settlementSweepsNight` (`finance/lending-night.ts:105`) and `crpRentalNight` (source-verified) |
| Repeatable/economical | Pass | Acreage-report day read from state (`programs.ts:649-714`) (source-verified) |

## Trace

`postFsaArcPlc` (`engine/programs.ts:1219`) checks the filed acreage-report day against the published day-137 deadline and pays only when eligible; a late report withholds payment. `fsaEligibility` (`:168`) and `programStackingConflict` (`:74`) are live from `programsToolEntries`. `settlementSweepsNight` (`finance/lending-night.ts:105`) calls `auditComplianceFilings` (`:123`) and `postFsaArcPlc` (`:127`), so approvals reach Night cash/receivables. No runtime probe was run.
