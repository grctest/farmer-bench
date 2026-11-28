# Findings and fixes — opportunity-rotation-farmer

**Lens:** Do opportunities rotate to newly active domains across a pivot season?
**Verdict:** PASS — no open findings.
**Finding count:** 0 open
Severity order: High > Medium > Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/observation probe, or both.


## Now-fixed items (verified against current source; stale findings removed)
- Stale finding "visible list is a fixed leading slice that never rotates" — resolved: relevance sort in `visibleProfitOpportunities` plus `selectObservedOpportunities`; `tax` observed entering the slice at day 90.
- Stale finding "doc says four, source uses eight" — resolved: `lat.md/tools.md#Observations` now says eight, matching `MAX_OBSERVED_OPPORTUNITIES = 8`.
- Stale finding "phantom advertised tools" — resolved: `validateRegisteredToolReference` gates every lever tool (profit-opportunities.ts 793) and metered export tool swapping (788–792).
- Stale finding "observation entries lack tool/label/requires" — resolved: buildObservation projects all four fields (observe.ts 2523–2537).

## Re-run note
This document replaces the previous audit pack. Every previously claimed gap was re-checked against current `src/`; items resolved by recent changes are recorded above as **now-fixed** and are no longer counted as open findings.
