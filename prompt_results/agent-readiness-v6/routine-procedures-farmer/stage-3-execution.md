# Stage 3 — Execution

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `manage_livestock` actions `dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental` dispatch with exact names, species gates, per-head cost, seeded complication and bounded records?

## Trace

| Element | Value |
|---|---|
| Public tool | `manage_livestock` (livestock domain) |
| Registration | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; action table in `registry-livestock-husbandry.ts` lines 1594-1598 (`dehorn`, `castrate`, `tag_id`, `hoof_trim`, `dental` → `routineProcedureHusbandry`) |
| Engine | `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` (line 210), `#ROUTINE_PROCEDURES` (line 36: dehorn 2200c/0.6, castrate 1800/0.5, tag_id 600/0.3, hoof_trim 1400/0.6, dental 900/0.7, pen_cleaning 1200/0.3), `#MAX_PROCEDURES_PER_HERD` (20) |
| Seed stream | `husbandry.routine` (declared in `src/farmbench/core/rng.ts` line 72), coordinate `(day, phase=night, routine, herdId)`, index = sequence
| Cost | `max(1, round(costCents × max(1, head)))`; `INSUFFICIENT_FUNDS` when cash is short
| Complication | seeded `draw < complicationRate`; 50% extra cost, `COMPLICATION_WITHDRAWAL_DAYS * 4` ticks, a treatment record, `followUpDueDay`
| Records | `PROC-<year>-<herd>-<procedure>-<sequence>`, sequence from the highest retained suffix, capped at 20
| Persisted state | herd procedures, treatments, ledger
| Ledger/NAV | `veterinary` debit / `cash` credit (plus complication cost)
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass (same-day repeat refused with `PRECONDITION_FAILED`).
