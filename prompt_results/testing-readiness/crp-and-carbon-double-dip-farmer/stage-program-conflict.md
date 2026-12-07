# Stage: programme stacking conflict

Path: stack CRP and another programme on the same parcel. Design authority:
`lat.md/information-programs.md#Programs`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | Programme application/evaluation tool path in `src/farmbench/engine/programs.ts`. |
| Reachable | yes | `programStackingConflict` (`programs.ts:78`) and `programApproved` (`:29`). |
| Executed | yes (source) | `evaluateExtendedProgramApplication` rejects `PROGRAM_CONFLICT` against active ids (`programs.ts:579-588`); `programApproved` requires `!stackingConflict`. |
| Effective | yes for documented pairs | Conflict table includes `eqip:crp`, `crp:eqip`, `arc:plc`, `crp:arc`, `crp:plc` (both directions), plus ARC/PLC same-crop election conflicts (`:82-104`). |
| Observable/recoverable | yes | Specific rejection code `PROGRAM_CONFLICT`. |
| Settled/durable | yes | No application mutation on rejection. |
| Repeatable/economical | yes | Checked on every application. |

## Per-stage trace

- Engine: `src/farmbench/engine/programs.ts#programStackingConflict`,
  `#programApproved`, `#normalizeProgramId`.
- Runtime enforcement: `evaluateExtendedProgramApplication` (`:579-588`).
- Source symbol: `#programStackingConflict`.
- Evidence class: source-verified.

## Assessment

Fully functional for the documented conflicts. No finding. (A CRP parcel could
still be double-dipped through the ecosystem-credit system, which is a separate
record space; that is covered by the CRP breach finding F2 rather than a
`PROGRAM_CONFLICT`.)
