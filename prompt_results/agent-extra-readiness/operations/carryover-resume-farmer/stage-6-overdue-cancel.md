# Stage 6: Overdue cancel

Is `OVERDUE_AUTO_CANCEL_DAYS` honored before an overdue order cancels?

**Verdict: Functional with an off-by-one boundary.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `OVERDUE_AUTO_CANCEL_DAYS = 21` (`carry-over.ts:114`), `overdueCancelDue` (`:539-548`), `OVERDUE_BUMP_CAP = 7` (`:123`) |
| Registration/availability | exported; used in the Night carryover pass (`scheduler/index.ts:2208-2212`) |
| Handler | `isOverdue(...) && overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` |
| Engine mutation | `cancelWorkOrder(carried, 'overdue_window_closed')` (`scheduler/index.ts:2214`) |
| Scheduler/Night caller | Night pass, after due-year anchoring (`:2185-2193`) |
| Persisted state/invariants | priority bumped up to 7 times (`overdueBumps`), then held |
| Observation/alert | `OVERDUE_ORDER` notice every overdue night; message distinguishes bump vs budget spent vs cancelled (`:2215-2242`) |
| Ledger/NAV | no sunk-cost booking on this path (unlike `applyResumeCancel`) |
| Source symbol | `src/farmbench/engine/scheduler/carry-over.ts#overdueCancelDue` |
| Evidence class | source-verified |

Because the comparison is strict `>` and `overdueDays` is a whole-day difference, an order exactly 21 days overdue is not cancelled; it is bumped/held and cancels the next night (22). The doc and constant comment say it cancels "at 21 days" / "this many days past" (FB-07-02, Low). The paused-order path uses `>=` (`scheduler/index.ts:2150-2151`), so the two caps differ by a day at their boundary.
