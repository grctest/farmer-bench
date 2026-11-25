# Stage 6 — Observation

**Design intent.** `lat.md/tools.md#Observations`: alerts must surface risks in time to act and name an enabling tool.

**Exposed / reachable.** `predationAlerts` (`predation.ts:578-650`) emits low bedding, high pest, overdue hygiene and recent kill alerts; `observe-views.ts:1790-1804` infers `enablingTool` from `requires` (`manage_predation action=hygiene`). `observe-alerts.ts:968-979` adds a range-housing kill alert with `enablingTool: 'move_herd'`. `buildObservation` (`observe.ts:667`) includes `predationRiskBand` in herd views (`foundation.ts:464`) and the alert list. `manage_predation action=risk` supplies the detailed band on demand.

**Broken / missing.** The detailed seasonal band (`predatorId`, `peakDay`, `daysToPeak`, `nightlyRiskPct`, control efficacy) is **not** in `buildObservation`; only the event-count `predationRiskBand` is. No alert fires pre-loss when a band is approaching its peak or when no control is installed. `predation:risk` alerts fire after kills have already landed. `enablingTool` values for hygiene alerts are whole strings like `manage_predation action=hygiene` rather than a bare tool name, which some dispatchers may not resolve.

**Fix.** Add the `predationRiskView` fields to `herdDecisionProjection`, emit a pre-peak alert with `enablingTool: 'manage_predation'`, and normalise `requires` strings to the bare tool name plus an `action` hint.
