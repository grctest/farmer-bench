# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Origin and hop alerts: `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `#fieldDecisionProjection`, `#environmentalReadinessAlerts`, `#postharvestAlerts`, `#noticeEnablingTool`, `#namedDeadlines`.
- Observation assembly: `src/farmbench/engine/observe.ts#buildObservation`.
- Enabling tools validated against the registry: `src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`; legacy aliases normalised by `src/farmbench/engine/enabling-tool-aliases.ts#resolveEnablingTool`.
- Sale-gate refusals name a clearing tool: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`.
- Residual: an alert can only name a hop the gate can see; the replacement-herd episode gap is invisible after 14 days (F-03-01).
