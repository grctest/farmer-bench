# Stage 3 — Execution

## Stage verdict: Partially functional

All five action names are real, species-gated, per-head priced, complication-rolled on an isolated stream and bounded; no invented `tag` action exists.

## Scope

Trace `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`: exact names, species gates, per-head cost, seeded complication and bounded records.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock` livestock `*`, single action table; no `tag` tool | source-verified |
| Provider schema/fallback/aliases | action names `dehorn`,`castrate`,`tag_id`,`hoof_trim`,`dental` admitted | source-verified |
| Dispatcher validation | `isRoutineProcedure` guard returns `UNKNOWN_PROCEDURE` for unknown actions (registry-livestock-husbandry.ts:1298-1301) | source-verified |
| Handler | `routineProcedureHusbandry` checks species denied for swine, derives skill and calls `applyRoutineProcedure` (registry-livestock-husbandry.ts:1302-1339) | source-verified |
| Engine | `ROUTINE_PROCEDURES` costs/skills/species/complication rates (routine-husbandry.ts:26-80), `procedureAllowsSpecies` (86), per-head integer cost (195-198), `uniform(seed,'husbandry.routine',…)` (202-209), ring-capped records (190-194) | source-verified |
| RNG stream | `husbandry.routine` in `src/farmbench/core/rng.ts#RNG_STREAMS` | source-verified |
| Scheduler/Night caller | synchronous procedure; no work order | source-verified |
| Persisted state/invariants | `herd.procedures` cap 20 enforced in engine and invariant | source-verified |
| Observation | result data reports `complication`, `costCents`, `ignoredArgs` | source-verified |
| Ledger/NAV/scoring | `veterinary`/`cash` posting, cash set from `accountBalanceCents` | source-verified |

## Positive path

A qualified operator tags a sheep for 600¢/head; a clean draw leaves no complication and appends one bounded record with a positive health delta.

## Negative/guard path

Swine dehorn is refused `WRONG_SPECIES`; insufficient cash gives `INSUFFICIENT_FUNDS`; a complication adds a treatment and a second ledger posting.

## Findings

- No additional defect independently confirmed at this stage. v4 F2/F6 (caller-trusted skill, missing qualification gate) are closed in current source.

Source label: source-verified throughout. No runtime probe was run.
