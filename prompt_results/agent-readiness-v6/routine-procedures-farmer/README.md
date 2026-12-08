# Routine-procedures farmer audit

Persona: stockmanship technician. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behavior is **not re-probed**; no dispatcher probe was authorized. All findings are source-verified unless labelled otherwise.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

The routine-procedure tech tree is exposed, reachable, executed, effective and settled for the five dispatched actions (`dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental`). It is not fully functional because complication follow-up is write-only (no reader), one published procedure (`pen_cleaning`) has no tool handler, and handler/engine species codes and record-ID prefixes drift.

## Enhancement pass

Re-verified against current `src/farmbench` (source-only; runtime not re-probed): 2 confirmed (RP-02, RP-03), 1 corrected (RP-04 scope: `husbandry_task task=pen_cleaning` works; the `manage_livestock` action and its alert are dead ends), 0 invalidated, 1 new (NEW-01, year-blind procedure recency window). See [findings-and-fixes.md](./findings-and-fixes.md) and [verification.md](./verification.md).

## Technical vs economic result

- Technical support: **Partially functional**. Core actions dispatch to `applyRoutineProcedure`, post integer-cent per-head cash, roll a seeded complication on `husbandry.routine`, append bounded records, write treatment withdrawal and feed the sale multiplier/welfare score. Gaps: `followUpDueDay` has no consumer; `pen_cleaning` is unreachable from the tool surface.
- Economic result: **Not verifiable** from source alone. Procedure history does reach realized sale price through `procedureAdjustedSaleCents`, but one fixed seed is not evidence of persona profitability and no 365-day run was made.

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](./stage-1-orientation.md) | Pass with friction |
| 2 Skill gating | [stage-2-skill-gating.md](./stage-2-skill-gating.md) | Pass |
| 3 Execution | [stage-3-execution.md](./stage-3-execution.md) | Partially functional |
| 4 Downstream reads | [stage-4-downstream-reads.md](./stage-4-downstream-reads.md) | Pass for score/sale, fail for follow-up |
| 5 Vet interplay | [stage-5-vet-interplay.md](./stage-5-vet-interplay.md) | Pass |
| 6 Complication costs | [stage-6-complication-costs.md](./stage-6-complication-costs.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](./stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding counts

- Critical 0, High 0, Medium 3 (RP-02, RP-04, NEW-01), Low 1 (RP-03).
