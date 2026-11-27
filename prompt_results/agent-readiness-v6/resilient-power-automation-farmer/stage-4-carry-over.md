# Stage 4: Carry-over — resilient-power automation farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Standing rules/assets persistence, paused-order revalidation, stale cancellation with priced sunk cost, and no silent auto-resume of operator pauses.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_work_order_resume`, `set_resume_conditions`, `resume_work_order` in `tools/registry/scheduler.ts` | source-verified |
| Provider schema / fallback | Order id, condition keys registered | source-verified |
| Dispatcher validation | `resumeConditionsMet` requires observed conditions | source-verified |
| Handler | `engine/scheduler/carry-over.ts#autoResumeDecision` (502), `#applyResumeCancel` (600) | source-verified |
| Engine mutation | `autoResumeDecision` returns cancel/hold/resume; cancellation posts `losses`/`cash` sunk cost | source-verified |
| Scheduler / Night caller | `scheduler/index.ts:1445,1526` call the decision; `:1788` calls `applyResumeCancel`; `tools/registry/scheduler.ts:353,1251` also call it | source-verified |
| Persisted state / invariants | `AUTO_CANCEL_PAUSED_DAYS=21`, `OVERDUE_AUTO_CANCEL_DAYS=21`; unique notice ids | source-verified |
| Observation / alert | Decision codes (`WEATHER_WINDOW_CLOSED`, `WORK_ORDER_PAUSED`, `NO_OPERATOR`) returned as notices with enabling tools | source-verified |
| Ledger / NAV / scoring | Zero-cost decisions leave the ledger untouched; priced cancellations post once | source-verified |

## Positive path

A paused order with conditions met and a free operator resumes automatically; an operator pause is held until the operator explicitly resumes.

## Negative / guard path

A pause older than 21 days or a closed agronomic window cancels with a deterministic notice and one sunk-cost posting; unmet conditions hold without mutation.

## Exact source citations

- `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`, `#applyResumeCancel`, `#resumeConditionsMet`, `#AUTO_CANCEL_PAUSED_DAYS`
- `src/farmbench/engine/scheduler/index.ts:1445,1526,1788`
- `src/farmbench/tools/registry/scheduler.ts:353,1251`

## Evidence labels

**source-verified**; no runtime probe. The `paused_operator` hold at `carry-over.ts:553-560` directly answers the no-silent-resume requirement.

## Stage-specific findings

No source-verified defect at this stage.
