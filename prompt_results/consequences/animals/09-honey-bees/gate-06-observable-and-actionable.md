# Gate 6 - Observable and actionable

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Status tools**: `get_apiary_quality`, `get_bee_treatment_guard`, `get_herd_status`,
  `get_inventory`, notices.
- **Engine sources**: `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection`
  (siting, forage, bloom, mite, winter risk), `#honeyGrade`, `#buyerChannelGate`;
  `src/farmbench/engine/bees.ts#apiaryAlerts`, `#deriveSplitReady`, `#deriveWinterRisk`.
- **Disclosure**: starvation, mites above threshold, queen failure, dearth, spray drift, smoke
  taint, weak colonies, winter risk, enabling tool.
- **Recovery hints**: `manage_bees` action names in messages.

Result: **PASS**.
