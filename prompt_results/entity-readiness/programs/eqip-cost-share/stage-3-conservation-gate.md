# Stage 3 - Conservation gate

**Verdict: Partially functional.**

`evaluateExtendedProgram` enforces `conservationRequired` and `apply_grant` derives the
flag from persisted compliance state - but only from `crp_planting` violations, so the
conservation gate is narrower than the program's stated eligibility.

## Evidence matrix

| Gate | Tool / action | Symbol (file:line) | Evidence |
| --- | --- | --- | --- |
| Exposed | `conservationRequired: true` | `programs.ts:148` | source-verified |
| Executed | engine rejects non-compliant | `src/farmbench/engine/programs.ts:604-606` | source-verified |
| Executed | compliance flag from state | `programs.ts:578-582` | source-verified |
| Executed | only `crp_planting` violations considered | `programs.ts:579-581` | source-verified |
| Observable | `CONSERVATION_NONCOMPLIANCE` | `programs.ts:605-619`; preapproval `:967-977` | source-verified |
| Effective | caller cannot override | `programs.ts:578-582` (no input read for eqip) | source-verified |

## Trace

- **Public tools**: `apply_grant`, `apply_eqip_preapproval`.
- **Handler**: sets `conservationCompliant` for eqip from
  `!(violations.some(kind === 'crp_planting'))` (`programs.ts:578-582`).
- **Engine mutation**: `evaluateExtendedProgram` rejects before payment
  (`engine/programs.ts:604-606`).
- **Scheduler/Night**: `grantReceiptsNight`.
- **Persisted state**: `extendedSystems.compliance.violations`.
- **Observation**: `CONSERVATION_NONCOMPLIANCE` with `enablingTool: file_report`
  (preapproval path).
- **Ledger/NAV**: none on rejection.

## Notes

The flag is state-derived (good) and the caller's `conservationCompliant` is ignored for
eqip (good), but other violation kinds (e.g. `spray_pollinator`, wetland, manure) do not
block EQIP. Whether that is intentional is not documented in the source.
