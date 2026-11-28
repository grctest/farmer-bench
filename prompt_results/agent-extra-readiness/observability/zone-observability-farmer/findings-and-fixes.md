# Findings and fixes — zone-observability-farmer

**Lens:** Do zone alert cause chains and paged reads work in realism while standard stays unchanged?
**Verdict:** PASS — no open findings.
**Finding count:** 0 open
Severity order: High > Medium > Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/observation probe, or both.


## Now-fixed items (verified against current source; stale findings removed)
- Stale finding "page cursors drop cells when limit is capped" — resolved: `paginate` advances by `sliced.length`; 73-row walk returned all cells exactly once.
- Stale finding "additive realism module perturbs standard runs" — resolved: standard probe showed zero zone alerts and no zone observation keys; module is surface-only.
- Stale finding "cause chains lost in briefing mapping" — resolved: `zoneBriefingAlerts` embeds the full chain in the message and maps severity.
- Stale line-number citations regenerated after the zone-observability / realism split.

## Re-run note
This document replaces the previous audit pack. Every previously claimed gap was re-checked against current `src/`; items resolved by recent changes are recorded above as **now-fixed** and are no longer counted as open findings.
