# Stage 5 — Stacking

Enforce stacking conflicts across normalized programme keys.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `apply_grant` (programs registry) and the ARC/PLC election path. |
| Reachable | Finance domain. |
| Executed | `normalizeProgramId` (programs.ts:54) collapses `arc_plc:ARC:crop` -> `arc` and `arc_plc:PLC:crop` -> `plc`; `programStackingConflict` (line 78) is symmetric and `programStackingAllowed` (line 108) checks every pair. |
| Effective | Same-program duplicates conflict (line 82), ARC vs PLC on the same crop conflict (lines 85-90), and the explicit set covers eqip/crp/arc/plc pairs (lines 94-104). |
| Observable/recoverable | Rejection before any application is written. |
| Settled/durable | Conflicts evaluated on the persisted application list. |
| Repeatable/economical | Duplicate elections are rejected. |

## Per-stage trace

- **Tool/schema:** `apply_grant {programId, answers?}`.
- **Handler:** `src/farmbench/tools/registry/programs.ts#programsToolEntries`.
- **Engine mutation:** applications only on success.
- **Scheduler/Night caller:** read at payment.
- **Persisted state/invariants:** applications.
- **Observation/alert:** rejection payload.
- **Ledger/NAV:** none at election.
- **Source symbol:** `src/farmbench/engine/programs.ts#normalizeProgramId`,
  `#programStackingConflict`, `#programStackingAllowed`.
- **Evidence class:** source-verified.

## Notes

Bookkeeping keys are filtered by base id (`parts[0]`), so a prefix like
`program_preapproval:` normalizes to its own base and does not collide with a
real program. Conflict is symmetric (`left:right` and `right:left` both listed).
