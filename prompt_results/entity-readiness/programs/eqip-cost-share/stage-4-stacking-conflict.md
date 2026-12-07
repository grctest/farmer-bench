# Stage 4 - Stacking conflict

**Verdict: Fully functional.**

`eqip:crp` is in the shared conflict table and is enforced in both `apply_grant` and
`evaluateExtendedProgram` (and at preapproval), so an EQIP claim on CRP-enrolled acreage
is rejected.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | conflict table includes `eqip:crp`/`crp:eqip` | `src/farmbench/engine/programs.ts:94-104` | source-verified |
| Executed | `apply_grant` pre-check | `programs.ts:545-556` | source-verified |
| Executed | engine re-check | `engine/programs.ts:579-588` | source-verified |
| Executed | preapproval pre-check | `programs.ts:978-989` | source-verified |
| Executed | `conflictsWith: ['crp']` on the eqip definition | `programs.ts:143` | source-verified |
| Observable | `PROGRAM_CONFLICT` | `programs.ts:551-555`, `:986-988` | source-verified |

## Trace

- **Public tools**: `apply_grant`, `apply_eqip_preapproval`.
- **Handler**: `programStackingAllowed([...stackableApplications, 'eqip'])`
  (`programs.ts:546`, `:979`).
- **Engine mutation**: `evaluateExtendedProgram` also checks active ids against
  `definition.conflictsWith` and `programStackingConflict` (`engine/programs.ts:579-588`).
- **Scheduler/Night**: n/a.
- **Persisted state**: `programsState.applications`.
- **Observation**: `PROGRAM_CONFLICT` with the active applications.
- **Ledger/NAV**: none on rejection.

## Notes

`stackableApplications` filters bookkeeping markers (including
`eqip_preapproval:`) so the preapproval record itself does not create a false conflict
(`programs.ts:187-213`).
