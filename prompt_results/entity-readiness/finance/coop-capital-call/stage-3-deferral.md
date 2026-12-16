# Stage 3 — Deferral (co-op capital call)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Tool deferral bounded | `coop_capital_call` with `defer:true` refuses at `deferrals >= COOP_CALL_DEFERRAL_CAP` (3) with `DEFERRAL_CAP_REACHED` | Pass |
| Persisted per call id | `coop_call_deferrals:<id>` funds key | Pass |
| Night auto-defer | `settleDueCoopCapitalCalls` shifts 7 days and increments deferrals when cash is short, even past the cap | Pass (by design) |
| Cap notice | `DEFERRAL_CAP_REACHED` notice when the Night sees the cap | Pass |
| Default timing | `settleOverdueCoopCalls` runs after the same Night's deferral and defaults when `deferrals > cap`, i.e. immediately after the 4th deferral rather than on the shifted due date | **Gap (COOP-B)** |

Finding **COOP-B** (Medium): order and predicate cause a default 7 days before the newly deferred due date. Fix: default only when the item is actually due (`dueYearIndex/dueDay <= clock`) and `deferrals > cap`, or reorder the passes. Positive regression: a call with four deferrals defaults on its due date. Negative regression: it is not defaulted the night the 4th deferral is recorded.
