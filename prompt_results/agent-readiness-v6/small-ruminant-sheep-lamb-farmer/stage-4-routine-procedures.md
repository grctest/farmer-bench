# Stage 4 — Routine procedures

Stage verdict: **Fully functional by source**.

## Scope

`manage_livestock dehorn/castrate/tag_id/hoof_trim/dental` and `manage_herd_work schedule/trim`, with skill/qualification from state.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `manage_livestock dehorn/castrate/tag_id/hoof_trim/dental` and `manage_herd_work schedule/trim`, with skill/qualification from state. | source-verified |
| Reachable | `manage_livestock` action table (registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS); `manage_herd_work` (herd-work.ts registry). | source-verified |
| Executed | Aliases normalised (`scrapie_tag`→`tag_id`); sheep-only aliases rejected on other species. | source-verified |
| Effective | `routineOperatorSkill` ignores caller `skill`; `applyRoutineProcedure` enforces cash/qualification and bounded complication records. | source-verified |
| Observable/recoverable | Operator qualification and due work are observable; rejection codes are specific. | source-verified |
| Settled/durable | Procedure charges post once to the ledger and cash. | source-verified |
| Repeatable/economical | A qualified operator performs `hoof_trim` through either path; assert one procedure record, one charge and no duplicate. / Pass `skill: 99` from a low-skill caller; assert the state-derived skill still blocks the procedure with unchanged cash. | source-verified |

## Complete trace

- **Public tool / action and schema:** `manage_livestock dehorn/castrate/tag_id/hoof_trim/dental` and `manage_herd_work schedule/trim`, with skill/qualification from state.
- **Registration and availability predicate:** `manage_livestock` action table (registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS); `manage_herd_work` (herd-work.ts registry).
- **Handler:** Aliases normalised (`scrapie_tag`→`tag_id`); sheep-only aliases rejected on other species.
- **Engine mutation:** `routineOperatorSkill` ignores caller `skill`; `applyRoutineProcedure` enforces cash/qualification and bounded complication records.
- **Scheduler / Night caller:** `advanceHerdWorkNight` runs in the night composer; `runHoofTrimSession` completes qualified sessions.
- **Persisted state and invariants:** Procedure records are bounded by invariants; state-derived skill cannot be caller-forged.
- **Observation / alert:** Operator qualification and due work are observable; rejection codes are specific.
- **Ledger / NAV / settlement:** Procedure charges post once to the ledger and cash.

Exact source symbols: src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill; src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure; src/farmbench/engine/herd-work.ts#runHoofTrimSession; src/farmbench/engine/herd-work.ts#advanceHerdWorkNight.

## Positive path

A qualified operator performs `hoof_trim` through either path; assert one procedure record, one charge and no duplicate.

## Negative / guard path

Pass `skill: 99` from a low-skill caller; assert the state-derived skill still blocks the procedure with unchanged cash.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
