# Stage 5 - Stacking

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** Normalized program keys, symmetric conflicts, ARC/PLC same-crop conflicts, CRP/EQIP conflicts and bookkeeping-prefix filtering are enforced before mutation, and rejection leaves state unchanged.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `apply_grant` | order 27 area, programs group | grant handler | writes applications/funds | Night settles | applications | - | receivables | `tools/registry/programs.ts:503-1400` | source-verified |
| Executed | normalization | - | `normalizeProgramId` | ARC/PLC -> arc/plc | - | - | - | - | `programs.ts:54-63` | source-verified |
| Effective | conflict pairs | - | `programStackingConflict` | - | - | - | `PROGRAM_CONFLICT` | unchanged | `programs.ts:78-105` | source-verified |
| Effective | symmetry | - | - | - | - | - | - | - | `programs.ts:94-104` | source-verified |
| Effective | same-program duplicate | - | left === right | - | - | - | `PROGRAM_CONFLICT` | unchanged | `programs.ts:82` | source-verified |
| Effective | ARC vs PLC | - | same crop, different kind | - | - | - | `PROGRAM_CONFLICT` | unchanged | `programs.ts:83-90` | source-verified |
| Effective | bookkeeping filter | - | `stackableApplications` | - | - | - | - | - | `registry/programs.ts:194-206, 451-456` | source-verified |
| Executed | no partial mutation | - | returns original state | - | - | - | - | - | `registry/programs.ts:570-578, 752-760, 792-800` | source-verified |

## Trace

- `programStackingConflict` treats identical ids as conflicting, ARC-vs-PLC for the same crop as conflicting, and normalizes ids before a symmetric pair table (`programs.ts:78-105`).
- `stackableApplications` filters acreage/day/payment/document bookkeeping markers so they do not look like programmes (`registry/programs.ts:194-206, 451-456`).
- Every mutation branch runs `programStackingAllowed` before pushing applications; on conflict it returns the untouched state with `PROGRAM_CONFLICT` (`registry/programs.ts:570-578, 752-760, 792-800`).
- Correction path: the election branch filters a same-crop election before pushing the new key (`registry/programs.ts:1288-1305`).

## Findings

None. Duplicate elections of the same kind are replaced by the election branch, while conflicting ARC/PLC kinds are refused.
