# Verification — bin/silo steward farmer

## Documents and source read

- Prompt: `prompts/42-bin-silo-steward-farmer.md` (full).
- Design docs: non-test `lat.md/` inventory and `lat.md/agent-readiness.md`; root `README.md` and `CHANGELOG.md` consulted.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/storage.ts` (`storageToolEntries`, `manage_storage`, `store_grain`, aerate invoke at :634, `BIN_MOISTURE_SPREAD` at :1222), `src/farmbench/tools/registry/observability.ts` (`observabilityToolEntries`, :130-170), `src/farmbench/tools/registry/infrastructure.ts`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/registry/logistics.ts`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/engine/drying.ts` (`grainStorageRiskReadout`, `preSaleStorageRiskView`, `aerateGrainLot`, `aerationEquilibriumMoisturePct`), `src/farmbench/engine/storage-logistics.ts` (`binMixingDecision`, `binMixingSpoilageShare`, `transferGrainLot`, `rootQuantityCwt`, `advanceWetHoldingClocks`, `binPrepSpoilageMultiplier`, `BIN_PREP_COST_CENTS`), `src/farmbench/engine/market-system.ts` (`createMarketSystem`), `src/farmbench/engine/infrastructure-assets.ts` (`failedStorageSpoilageFactor`), `src/farmbench/engine/crop-quality.ts` (`advanceStoredCropQuality`, `grainGradeAfterAging`), `src/farmbench/engine/elevator.ts`, `src/farmbench/engine/market-sale-paths.ts` (`settledLotPriceCents`), `src/farmbench/engine/observe-alerts.ts` (`noticeEnablingTool`), `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/bin-entry.ts`.

## Evidence classes used

- **source-verified** for all symbol, caller, handler and mutation claims, including the caller-temperature override at `observability.ts:151-170`.
- **committed-artifact** for published reference-year profitability claims.
- **historical** for prior `agent-readiness-v4` material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, dispatcher probes, or live providers were executed. No seed/ruleset/opening scenario was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check live source before treating BS-10 as open.
- Persona economics (BS-08), exact shrink/grade arithmetic under a full season, and one-writer-per-quality-path are unresolved without a runtime probe.
