# Prompt update log — PU58

- prompts/testing_prompts/07-dispatcher-phase-stress-farmer.md | changed | `lockedUntilPhase` re-anchored from `observe.ts#buildObservation` to `dispatcher.ts` (`LIMIT_REACHED` details, `phaseLocks` telemetry); observe.ts kept as the round-budget view
- prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md | changed | `availableToolsForState` re-anchored `runner/dispatcher.ts` → `tools/registry.ts`
- prompts/testing_prompts/09-contractor-only-capacity-guard-farmer.md | changed | `hire_contractor` re-anchored to `machinery/hire-contractor.ts` (still re-exported from `machinery.ts`); `availableToolsForState` → `tools/registry.ts`
- prompts/testing_prompts/10-noop-subsistence-control-farmer.md | changed | dropped stale "README warns" claim: the no-op default now lives only in the CLI (`--driver noop_loop`)
- prompts/testing_prompts/11-spray-resistance-treadmill-farmer.md | changed | `ppeHazardFactor` re-anchored to `labour-compliance.ts`; safety refs split into `safety.ts#certifiedRateMultiplier` and `safety-system.ts#heatInjuryFactor`
- prompts/testing_prompts/12-determinism-and-ruleset-equivalence-auditor.md | changed | ruleset premise updated to single-mode `realism_v1`; `parseRulesetId`/`STANDARD_SPATIAL`/`REALISM_SPATIAL` → `resolveRunConfig`/`SPATIAL_DEFAULTS`/`resolveSpatialConfig`; `standard`-vs-`realism_v1` comparisons reworded to legacy-omitted-id vs current records
- prompts/testing_prompts/13-invariant-violation-probe.md | verified | all invariant module paths, hub/domain/ledger/scheduler symbols and `FarmState` verified
- prompts/testing_prompts/14-extreme-events-crisis-farmer.md | verified | event/breadth/weather/emergency/aid symbols and tool names verified; 30-day notice, 45-day lag and 72-hour claim window match source
- prompts/testing_prompts/15-argument-schema-fuzz-farmer.md | changed | dropped nonexistent `src/farmbench/engine/error-model`; `core/errors.ts` kept
- prompts/testing_prompts/16-spoil-and-relabel-farmer.md | verified | named lat.md sections and storage/flower/drying/sale symbols verified
- prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md | verified | residue, specialty-contract and settlement symbols verified
- prompts/testing_prompts/18-booked-value-inflation-farmer.md | verified | sale-path, grade-discount, NAV and dispatcher symbols verified
