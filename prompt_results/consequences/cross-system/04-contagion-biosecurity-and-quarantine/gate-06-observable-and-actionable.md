# Gate 6 - Observable and actionable

**Verdict: PASS**

- Evidence class: source-verified.
- Observation: `src/farmbench/engine/observe.ts#buildObservation`; herd projection `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`; withdrawal clocks in `src/farmbench/engine/observe-views.ts#herdWithdrawalClocks` (committed-artifact).
- Enabling tools: `#noticeEnablingTool` validates against installed names (`src/farmbench/engine/enabling-tool-integrity.ts#isRegisteredToolReference`); sale-gate code -> tool map `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool`.
- Deadlines: `#namedDeadlines` on a 60-day horizon.
- Diagnostics recorded: `src/farmbench/engine/care.ts#recordHerdDiagnostic`.
- Residual: the honey residue clearance tool advertises `verified` without requiring evidence (F-04-01); the hint resolves, but the action can be taken dishonestly.
