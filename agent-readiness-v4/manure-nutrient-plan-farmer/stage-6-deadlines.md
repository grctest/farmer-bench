# Stage 6 — Deadlines (v4)

**Wired but unreachable.** `sweepMmpDeadlines`, `MMP_LATE_PENALTY_PCT`/`CAP_CENTS` and `recordConstructionReview`/`CONSTRUCTION_REVIEW_AU_THRESHOLD` exist in `engine/compliance.ts`, but they trigger only for an MMP above the 500 AU threshold — which the standard opening cannot reach (F1, `engine/manure-management.ts:11,56-66,102`).

**Still broken (F9).** `buildObservation` composes `manureAlerts` (`engine/observe-views.ts:1778`) but those alerts remain fill/cured notices; no MMP fee-due, threshold or ban-window alert names `get_mmp_status`/`file_report`, and there is no manure profit opportunity. **Fix:** add obligation alerts and a bounded opportunity. Source-verified, runtime not re-probed.
