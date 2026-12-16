# Gate 4 - Propagating

**Verdict: PASS**

- Evidence class: source-verified.
- Alerts name the affected entity ids through their data payloads and are built per entity: `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (herd id), `#fieldDecisionProjection` (field/zone), `#environmentalReadinessAlerts`, `#postharvestAlerts` (lot ids), `#perennialPaybackAlerts` (block/field), `#valueAddedAlerts`, `#weedManagementAlerts`.
- Downstream coupling is named through the same ids used at settlement (lot id, herd id, field id), not text adjacency.
- The prompt tool slice is derived from the same alerts (`src/farmbench/providers/prompt.ts#visibleToolNames`), so an affected entity's enabling tool leads if it is registered and available.
- Residual: entities beyond the bounded alert caps are summarized by count (F-12-02).
