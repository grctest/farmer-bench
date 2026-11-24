# 02 — Scoring (v4, seed 1)

**Works.** `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` and `#bcsTrend` remain live; `track_condition` seeds the bounded 14-entry `conditionScoreHistory` and the Night tick appends to it. `get_herd_status` now publishes `bcsTrend: bcsTrend(herd.conditionScoreHistory ?? [])` (`src/farmbench/tools/registry/foundation.ts:271`), so the direction the trend is computed from is directly readable. `get_welfare_report` also returns a trend. No v3 finding targeted this stage; the v3 positive checks still hold.

**Gap.** The trend reaches `get_herd_status`, but no `allAlerts` entry fires on a falling trend (F-05), so an agent that does not poll the status tool gets no early warning. `src/farmbench/engine/livestock-reserves.ts#conditionDrift` exists but condition change in the live tick is still a small inline term.

**Agent impact.** Scoring itself is correct and now observable; the missing piece is proactive surfacing. Source-verified, runtime not re-probed; no regression found.
