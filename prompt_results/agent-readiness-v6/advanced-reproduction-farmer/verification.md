# Verification — advanced-reproduction farmer

## Documents and source read

- Prompt: `prompts/70-advanced-reproduction-farmer.md` (full).
- Design docs: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md` inventory, `lat.md/tool-domains.md`, `lat.md/livestock-systems.md` (Advanced reproduction; Genetics and breeding; Nutrition and growth), `lat.md/livestock.md`, `lat.md/finance.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, `lat.md/scoring.md`; root `README.md` and `CHANGELOG.md`.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `#exportToolSchemas`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`; `src/farmbench/tools/input-schema-fallbacks.ts` and `input-schema-fallbacks.json`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts:1169,1387`; `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries`; `src/farmbench/tools/registry/foundation.ts#herdStatus`; `src/farmbench/tools/registry/advanced-systems.ts#geneticsTool`; `src/farmbench/engine/advanced-reproduction.ts` (`SYNC_PROTOCOLS`, `breedable`, `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`, `advancedReproductionAlerts`); `src/farmbench/engine/livestock-ration.ts#conceptionProbability`; `src/farmbench/core/rng.ts#RNG_STREAMS`, `#uniform`, `#rngPhaseCoordinate`; `src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection`, `#syncProtocolConception`; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`, `#BREEDING_WINDOWS`; `src/farmbench/engine/livestock-tick.ts:535,1119`; `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (:542-565,993); `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/observe-views.ts:1779`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; `src/farmbench/engine/state/invariants-extra.ts:455-478`.

## Evidence classes used

- **source-verified** for all registry, schema, dispatcher, handler, engine, Night, observation, ledger and invariant claims.
- **committed-artifact** for `docs/reference/scripted-year-baseline.json` profitability flags.
- **historical** for prior `agent-readiness*/` material consulted only after current-source analysis.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, fixed-seed dispatcher probes, runtime probes or live providers were executed. No seed, ruleset, opening scenario or livestock-detail level was played. Runtime behavior is explicitly not re-probed.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check AR-01 through AR-05 before treating them as open.
- Persona economics, second-protocol-cycle repeatability and seeded outcomes across a full 365-day season remain unresolved without a runtime run.
- `get_genetics` and `syncProtocol*` helpers are reported as advisory from call-site analysis only.
