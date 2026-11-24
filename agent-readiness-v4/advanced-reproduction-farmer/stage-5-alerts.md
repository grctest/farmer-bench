# Stage 5 — Alerts (v4, seed 1)

**Works (F-02 still fixed).** `src/farmbench/engine/advanced-reproduction.ts#advancedReproductionAlerts:343-370` is merged into observation — after the refactor this is `src/farmbench/engine/observe-views.ts` `allAlerts` (`:1757-1784`, entry at `:1771`) — and emits informational events such as "Timed AI due on H-002".

**Still-open (AR-09).** The alerts still lack `enablingTool`, a structured due date/`daysUntil`, `protocolId`, and a terminal `expired` state; there is no manual-resolve follow-up because Night resolves autonomously. No settlement alerts for ET or calving were added.

**Agent impact.** Pending work is visible but not actionable through the alert itself. Source-verified, runtime not re-probed; no post-v3 fix landed.
