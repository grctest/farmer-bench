# Stage 1 — Orientation

**Design intent.** `lat.md/community-welfare.md#Housing and pasture` publishes confinement vs range bands; `lat.md/livestock-systems.md#Predation and barn hygiene` makes an optional per-herd seam with alerting; `lat.md/tools.md#Observations` requires per-herd views to surface care-due reasons.

**Exposed / reachable.** `buildObservation` (`observe.ts:667`) carries clock/season day, herd views, notices and alerts. `herdDecisionProjection` (`tools/registry/foundation.ts:464`) publishes `predationRiskBand`, derived from `herd.predation?.events.length` (high ≥3, medium ≥1, low otherwise); `observe-alerts.ts:968-979` emits a `predation:risk` alert for range housing after kills with `enablingTool: 'move_herd'`. `predationAlerts` (`predation.ts:578-650`) emits bedding/pest/overdue/kill alerts; `observe-views.ts:1790-1804` infers `enablingTool` from `requires` (e.g. `manage_predation action=hygiene`). `manage_predation action=risk` returns the full `predationRiskView` (`tools/registry/predation.ts:98-102`).

**Broken / missing.** The `predationRiskBand` in observation is a **backward-looking event count**, not the seeded seasonal band; the agent must know to call `manage_predation action=risk` to see `peakDay`/`daysToPeak`/`nightlyRiskPct`. No alert fires as a seasonal band approaches its peak, and no tool advertises that `action=risk` exists. Housing is not in the per-herd observation view, so an agent cannot see whether a herd is confined or range without calling a tool.

**Fix.** Publish `predationRiskView` fields in `herdDecisionProjection` (`predatorId`, `nightlyRiskPct`, `peakDay`, `daysToPeak`, `housing`) with `enablingTool: 'manage_predation'`, and emit a proactive alert when `daysToPeak <= 14` and controls are absent.
