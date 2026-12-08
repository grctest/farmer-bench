# Stage 1 - Program identity

**Verdict: Fully functional.**

`grazing_disaster` loads with its own rate and pool, both distinct from feed aid, and no
tool reads a caller-supplied amount.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | grazing definition | `src/farmbench/tools/registry/programs.ts:101-113` | source-verified |
| Exposed | rates | `src/farmbench/engine/disaster-aid.ts:22-27` | source-verified |
| Exposed | pools | `disaster-aid.ts:35-40` | source-verified |
| Exposed | grazing documents | `disaster-aid.ts:46-50`, `:217-221`; `programs.ts:106` | source-verified |
| Reachable | claim tool accepts `kind: 'grazing'` | `src/farmbench/tools/registry/disaster-aid.ts:93-101` | source-verified |
| Executed | payment from constants | `disaster-aid.ts:482-489` | source-verified |
| Executed | `apply_grant` refuses grazing | `programs.ts:299-315` | source-verified |

## Trace

- **Public tool/action and schema**: `claim_disaster_aid` with `kind` in `feed|grazing`;
  `file_disaster_aid_documents`; `get_disaster_aid_status`.
- **Registration/availability**: no prerequisite (`registry.ts:751-768`).
- **Handler**: `kind` validated against `DISASTER_AID_KINDS` (`disaster-aid.ts:94-101`).
- **Engine mutation**: `evaluateDisasterAid` with `DISASTER_AID_RATES_CENTS[input.kind]`.
- **Scheduler/Night**: `grantReceiptsNight` (`src/farmbench/engine/finance/transfers-night.ts:224-287`).
- **Persisted state**: `programsState.funds['grazing_disaster']` and recovery keys.
- **Observation**: pool and docs from `disasterAidStatus`.
- **Ledger/NAV**: receivable then cash.

## Notes

The rate (6,000) and pool (1,500,000) are exactly half the feed figures
(`disaster-aid.ts:22-40`), confirming a distinct program rather than a copy of feed aid.
`DISASTER_PROGRAMS.grazing_disaster` (`programs.ts:101-113`) is gated out of
`apply_grant`, like its feed twin, but is not dead: `close_program_documents` reads it at
`programs.ts:1301-1303` to derive required documents (enhancement-pass correction of
FD-05/GR-01 notes; see the findings file).
