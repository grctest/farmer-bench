# Stage 5 — Stacking — acreage-report spot-check

## Stage verdict

Partially functional.

## Scope

`apply_grant` and ARC/PLC election must enforce `programStackingConflict`/`programStackingAllowed` across normalized keys while excluding bookkeeping keys; verify same-program duplicates, ARC/PLC conflicts, CRP/EQIP conflicts and partial mutation on rejection.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `apply_grant` `programs.ts`; `enroll_crp` `leases.ts:1080`; M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `programId`/`program_id` admitted | Admits keys | source-verified |
| Dispatcher validation | `normalizeProgramId` `programs.ts:50` | Enforced | source-verified |
| Handler | gate calls at `programs.ts:240`, `:372`, `:409`, `:614`; `leases.ts:1132` | Real handler | source-verified |
| Engine mutation | program application stored only on gate pass | Mutates | source-verified |
| Scheduler / Night caller | Night payment pass | Runs | source-verified |
| Persisted state / invariants | application keys; `assertStateInvariants` | Guarded | source-verified |
| Observation | conflict rejection code | Observable | source-verified |
| Ledger / NAV / scoring | no partial charge on rejection | Correct | source-verified |

## Positive path

`NON_PROGRAM_PREFIXES` filters FSA bookkeeping keys (`fsa_election_day:`, `fsa_acreage_day:`), `programStackingConflict` (`:74`) and `programStackingAllowed` (`:95`) use normalized keys, and `enroll_crp` now calls both gates (`leases.ts:1132-1136`) and returns `PROGRAM_CONFLICT` on conflict.

## Negative / guard path

`enroll_crp` builds its `stackable` set by filtering out every `crp:` key (`leases.ts:1125-1130`) before comparing against the new `crp:<parcelId>` key, so a CRP enrollment is never checked against another CRP/EQIP conflict in that set. The gate exists but the comparison excludes the very program it guards.

## Exact citations

- `src/farmbench/engine/programs.ts#normalizeProgramId` (`:50`)
- `src/farmbench/engine/programs.ts#programStackingConflict` (`:74`)
- `src/farmbench/engine/programs.ts#programStackingAllowed` (`:95`)
- `src/farmbench/tools/registry/programs.ts` (`:240`, `:372`, `:409`)
- `src/farmbench/tools/registry/leases.ts#enroll_crp` (`:1124`, `:1132`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| AR-06 | Low | `enroll_crp` excludes `crp:` keys from the stackable comparison set, so CRP self-conflict is not detected. |
