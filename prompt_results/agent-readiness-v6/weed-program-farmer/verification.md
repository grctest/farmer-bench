# Verification — weed-program farmer

## Method

Read the assigned prompt in full; read the non-test `lat.md/` implementation-map and focus docs plus root `README.md`/`CHANGELOG.md`; traced current `src/` from tool registration through schema fallback, dispatcher, handlers, Night dynamics, observation, settlement and invariants. Prior audit reports were not used as authority.

## Read list (exact paths)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`, `lat.md/precision-agronomy.md`, `lat.md/land-water.md`, `lat.md/crop-operations.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `src/farmbench/engine/agronomy.ts` (night field pass; `weedCompletionCharges`, `fieldMoaResistance`, `refinedRotationQualityFactor`), `soil.ts` (`advanceWeedSeedbank`, `decayHerbicideCarryover`, `projectWeedSeedbank`), `application-constraints.ts` (`resistanceFactorAfterSpray`, `weedToolDecision`, `reiOverrideConsequence`), `tillage-policy.ts`, `field-history.ts`, `crop-quality.ts`, `crop-operations.ts`, `crop-interventions.ts`, `harvest.ts`, `markets.ts`, `scoring.ts`
- `src/farmbench/tools/registry/field-work.ts`, `field-work-resistance.ts` (`withRecordedSprayMode`, `sprayThresholdBlock`), `registry-work-orders.ts`, `registry-work-order-activation.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts` + generated JSON
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `engine/state/invariants.ts`

## Evidence labels and limitations

- **source-verified**: cited lines/symbols read in the current tree; live night callers verified explicitly (`agronomy.ts:979-993,1521,1616`, `agronomy-field-weather.ts:119`).
- **committed-artifact**: published reference is dated scripted-driver evidence only.
- **historical**: prior audit IDs not used as authority.
- **runtime-probed**: none. No `bun test`, check chain, CLI, script, dispatcher probe or provider was run.
- No seed, rulesetId or opening scenario was executed; horizon is the nominal 365-day standard season.
- Concurrent edits produced transient `Input/output error` on some reads/writes; affected files were retried or staged through `/tmp` before inclusion.
