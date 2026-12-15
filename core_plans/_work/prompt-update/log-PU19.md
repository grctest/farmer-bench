# Prompt update log - PU19

- prompts/extra-prompts/spatial/13-grid-world-isolation-farmer.md | changed | get_grid_status now lives in tools/registry/grid.ts (not observability.ts); rollupCacheStats status payload is assembled by session-commit.ts#sessionSpatialTelemetry and emitted by dispatcher.ts
- prompts/extra-prompts/spatial/14-layer-inventory-farmer.md | changed | get_grid_status path corrected to tools/registry/grid.ts; GRID_ESTIMATE_LAYERS count updated to LAYER_NAMES.length + QUALITY_CHANNELS.length + 3 + 2 (two entry-local thermal fallback arrays)
- prompts/extra-prompts/spatial/15-field-delta-codec-farmer.md | changed | get_grid_status path corrected to tools/registry/grid.ts
- prompts/extra-prompts/spatial/16-rollup-cache-coherence-farmer.md | changed | get_field_status confirmed in observability.ts; rollupCacheStats payload attributed to session-commit.ts#sessionSpatialTelemetry (emitted by dispatcher.ts)
- prompts/extra-prompts/validity/01-publication-gate-farmer.md | verified | gates.ts V1-V9 symbols and validity doc anchors current; no stale facts
- prompts/extra-prompts/validity/02-fairness-knob-pinning-farmer.md | verified | FairnessModelEvidence/ValidityEvidence symbols and design-decisions anchor current
- prompts/extra-prompts/validity/03-reference-year-honesty-farmer.md | changed | replaced the "no profitability floor" premise with the current 1-cent PUBLISHED_PROFITABILITY_FLOOR_CENTS that only polices the profitable flag (no minimum-profit rejection)
- prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md | verified | calibration band/review symbols and validity anchor current
- prompts/extra-prompts/validity/05-calibration-registry-gate-farmer.md | verified | calibration-registry and scripts/calibration-report symbols current
- prompts/extra-prompts/validity/06-baseline-recompute-farmer.md | verified | baselines.ts symbols and validity-evidence anchor current
- prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md | verified | rankability/results/manager symbols and scoring anchor current
- prompts/extra-prompts/validity/08-scoring-policy-hash-farmer.md | verified | scoring policy hash and sealed-result symbols current
