# Stage 3 — Deferral

**Stage verdict: partially functional.**

Deferrals are automatic on insufficient cash and capped at three, but the call is defaulted on the third deferral night rather than after the rescheduled due date, and there is no agent-facing deferral action.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | No explicit deferral tool; deferral happens inside Night settlement. |
| Reachable | Due-day call with insufficient cash (`coop-system.ts:360`). |
| Executed | `settleDueCoopCapitalCalls` (`coop-system.ts:341-462`) then `settleOverdueCoopCalls` (`:283-299`), both Night. |
| Effective | Each shortfall moves due date +7 days and increments `coop_call_deferrals:<id>` (`coop-system.ts:358-410`); cap `COOP_CALL_DEFERRAL_CAP = 3` (`coop.ts:41`). `settleOverdueCoopCalls` defaults any item with deferrals `> 3` (`coop-system.ts:287-292`). |
| Observable | `DEFERRAL_CAP_REACHED` notice says "still owed … next due <shifted>" (`coop-system.ts:367-377`); ordinary deferral notice reports `n/3` (`:378-387`). Deferral count exposed through `coopDefaultExposure` (`:328-330`). |
| Settled | No posting while deferred; default path posts the write-down. |
| Repeatable | Deferral key increments monotonically. |

## Trace

- On the fourth due night (after three deferrals), `capReached` is true (`coop-system.ts:364`), the item is rescheduled to +7 days and the count becomes 4 (`:388-405`), then `settleOverdueCoopCalls` sees `4 > 3` and defaults it in the same Night (`:287-296`).
- The notice promises a future due date that will not occur.
- There is no member tool to choose to defer; the only member action is to pay (`finance.ts:1938`).

## Assessment

The cap is enforced, but the sequencing is off by one deferral period and the member has no deferral agency. Finding COOP-03 (Medium).
