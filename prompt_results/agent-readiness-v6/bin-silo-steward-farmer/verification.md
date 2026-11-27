# Verification — bin/silo steward farmer

## Method

Read the assigned prompt in full; read the non-test `lat.md/` implementation-map and focus docs plus root `README.md`/`CHANGELOG.md`; traced current `src/` from tool registration through schema fallback, dispatcher, handlers, Night shrink/quality pass, observation, sale outlets and invariants. Prior audit reports were not used as authority.

## Read list (exact paths)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/marketing-channels.md`, `lat.md/machinery-labor.md`, `lat.md/weather.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `src/farmbench/engine/storage-logistics.ts` (`binPrepSpoilageMultiplier`, `binMixingDecision`, `transferGrainLot`, `rootQuantityCwt`, `advanceWetHoldingClocks`, `siloHeatingRisk`, `storageCapacityAvailable`)
- `src/farmbench/engine/drying.ts` (`grainNightShrinkLoss`, `aerateGrainLot`, `aerationEquilibriumMoisturePct`, `grainStorageRiskReadout`), `market-system.ts:375-430`, `crop-quality.ts`, `markets.ts`, `elevator.ts`, `market-sale-paths.ts`, `infrastructure-assets.ts`, `bin-entry.ts`, `ledger.ts`, `scoring.ts`
- `src/farmbench/tools/registry/storage.ts`, `logistics.ts`, `observability.ts`, `infrastructure.ts`, `markets.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts` + generated JSON
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`, `tools/registry-types.ts`, `engine/state/invariants.ts`

## Evidence labels and limitations

- **source-verified**: cited lines/symbols read in the current tree; the single Night shrink caller and shared sale outlets verified.
- **committed-artifact**: published reference is dated scripted-driver evidence only.
- **historical**: prior audit IDs not used as authority.
- **runtime-probed**: none. No `bun test`, check chain, CLI, script, dispatcher probe or provider was run.
- No seed, rulesetId or opening scenario was executed; horizon is the nominal 365-day standard season.
- Concurrent edits produced transient `Input/output error` on some reads/writes; affected files were retried or staged through `/tmp` before inclusion.
