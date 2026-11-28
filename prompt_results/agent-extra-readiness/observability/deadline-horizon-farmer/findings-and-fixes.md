# Findings and fixes — deadline-horizon-farmer

**Lens:** Do payables, named contract dates and the RMA cutoff enter deadlines in time to act?
**Verdict:** PASS — no open findings.
**Finding count:** 0 open
Severity order: High > Medium > Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/observation probe, or both.


## Now-fixed items (verified against current source; stale findings removed)
- Stale finding "3-day payable window omits lease notice / RMA cutoff" — resolved: `namedDeadlines` uses `NAMED_DEADLINE_HORIZON_DAYS = 60` and RMA cutoff is injected explicitly with `report_crop_loss` (`observe-views.ts` 2997–3014).
- Stale finding "deadline entries have no enabling tool" — resolved: every named deadline validates and publishes `enablingTool` (`observe-alerts.ts` 426–437).
- Stale finding `upcomingObligationItems` default horizon wrong — resolved: callers pass explicit 60/14/30 horizons; function clamps to `[1,365]`.
- Stale line-number citations regenerated after the observe/observe-views/observe-alerts split.

## Re-run note
This document replaces the previous audit pack. Every previously claimed gap was re-checked against current `src/`; items resolved by recent changes are recorded above as **now-fixed** and are no longer counted as open findings.
