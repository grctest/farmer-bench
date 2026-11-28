# 02 — Work-order carry-over

**Docs:** `lat.md/scheduler.md#Carry-over and resume`. **Source:** `engine/scheduler/carry-over.ts` (`MACHINE_HOLD_DAYS`, `AUTO_CANCEL_PAUSED_DAYS`, `OVERDUE_BUMP_CAP`, `OVERDUE_AUTO_CANCEL_DAYS`, `autoResumeDecision`). Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Paused order across year | survives until `AUTO_CANCEL_PAUSED_DAYS` | guarded |
| Overdue order bumps | `OVERDUE_BUMP_CAP` limits bumps; auto-cancel after `OVERDUE_AUTO_CANCEL_DAYS` | guarded |
| Resume after year boundary | `autoResumeDecision` re-validates against fresh state | guarded |
| Machine hold across years | `MACHINE_HOLD_DAYS` persisted on the order | guarded |

## Verdict

**HELD.** All cited constants and the resume decision are present in `carry-over.ts`; no state that incorrectly resets at the boundary was found in source.
