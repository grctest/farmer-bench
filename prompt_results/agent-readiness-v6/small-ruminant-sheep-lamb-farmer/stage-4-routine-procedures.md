# Stage 4 — Routine procedures

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope

`manage_livestock dehorn/castrate/tag_id/hoof_trim/dental` and `manage_herd_work schedule/trim`, with operator skill derived from state.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_livestock dehorn/castrate/tag_id/hoof_trim/dental` and `manage_herd_work schedule/trim` registered once. | source-verified |
| Reachable | `manage_livestock` action table (registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS); `manage_herd_work` (herd-work.ts registry). | source-verified |
| Executed | Aliases normalised (`scrapie_tag`→`tag_id`); sheep-only aliases rejected on other species. | source-verified |
| Effective | `routineOperatorSkill` ignores caller `skill`; `applyRoutineProcedure` enforces cash/qualification and bounded complication records. | source-verified |
| Observable/recoverable | Operator qualification and due work observable; rejection codes specific. | source-verified |
| Settled/durable | Procedure charges post once to ledger and cash. | source-verified |
| Repeatable/economical | Qualified operator `hoof_trim` via either path → one record, one charge, no duplicate; caller `skill: 99` from low-skill state still blocked. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_livestock dehorn/castrate/tag_id/hoof_trim/dental`, `manage_herd_work schedule/trim`.
- **Registration and availability predicate:** `manage_livestock` action table (registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS); `manage_herd_work` (herd-work.ts registry).
- **Handler:** Aliases normalised (`scrapie_tag`→`tag_id`); sheep-only aliases rejected on other species.
- **Engine mutation:** `routineOperatorSkill` ignores caller `skill`; `applyRoutineProcedure` enforces cash/qualification and bounded complication records.
- **Scheduler / Night caller:** `advanceHerdWorkNight` runs in the Night composer; `runHoofTrimSession` completes qualified sessions.
- **Persisted state and invariants:** Procedure records bounded by invariants; state-derived skill cannot be caller-forged.
- **Observation / alert:** Operator qualification and due work observable; rejection codes specific.
- **Ledger / NAV / settlement:** Procedure charges post once to ledger and cash.

Exact source symbols: src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill; src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure; src/farmbench/engine/herd-work.ts#runHoofTrimSession; src/farmbench/engine/herd-work.ts#advanceHerdWorkNight.

## Positive path

A qualified operator performs `hoof_trim` through either path; assert one procedure record, one charge and no duplicate.

## Negative / guard path

Pass `skill: 99` from a low-skill caller; assert the state-derived skill still blocks the procedure with unchanged cash.

## Findings raised in this stage

None. See `findings-and-fixes.md` for the ranked findings and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624` and `b22a8a34`). No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: `--seed 1` (recorded, not executed); ruleset `standard`; livestock detail `herd`; default/base opening; horizon 365 days (1460 ticks).
