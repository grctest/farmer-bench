# Verification — greenhouse (manual source audit only)

**Runtime was NOT re-probed.** No shell, tests, lint, typecheck, `lat check`, scripts, or live providers were run (operator constraint). Nothing below claims a dispatcher path succeeds at runtime; verdicts rest on source traces + arithmetic.

## Symbol existence (all found in current source)
- `engine/greenhouse-climate.ts`: `enableGreenhouseClimate`, `setGreenhouseClimate`, `advanceGreenhouseNight`, `scoutGreenhouse`, `greenhouseDiseaseFactor`, `greenhouseDiseaseFactorForDay`, `greenhouseSettlementDiseaseFactor`, `releaseGreenhouseBeneficials`, `serviceGreenhouseClimate`, `greenhouseAlerts`, `disableGreenhouseClimate`.
- `engine/protected-cultivation.ts`: `buildProtectedStructure`, `advanceProtectedNight`, `protectedYieldFactor`, `frostBufferC`, `protectedCoverAcres`, `nextProtectedStructureId`, `clearProtectedStructureSeams`, `PROTECTED_STRUCTURES`.
- `engine/transplants.ts`: `raiseTransplants`, `useTransplantBatch`, `advanceTransplantNight`, `transplantAlerts`, `TRANSPLANT_CROPS`.
- `engine/postharvest.ts`: `buildPostharvestLine`, `processHarvestLot`, `advancePostharvestNight`, `postharvestProduceGrade` (prompt-named, present), `lotQuantityKg`/`kgToLotUnit`.
- Registries: `tools/registry/greenhouse.ts#greenhouseToolEntries`, `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, `tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `tools/registry/market-channels.ts#marketChannelsToolEntries`, `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#exportToolSchemas/#availableToolsForState`.
- `engine/labor-system.ts#createLaborSystem` + `runNightDomainPasses`; `engine/automation.ts#runNightAutomations` (via `engine/scheduler/index.ts`); `engine/state/invariants-extra.ts#assertGreenhouseState` (called from `invariants.ts:195`); `engine/observe.ts#buildObservation`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`.

## Live-caller checks (grep, source-verified)
- `advanceGreenhouseNight`/`advanceTransplantNight`/`advancePostharvestNight` ← `runNightDomainPasses` (labor-system:832/841/842), itself called on Night for owner-only (932) and hired (1425) paths.
- `advanceProtectedNight` ← `automation.ts:803` in scheduler Night.
- `greenhouseSettlementDiseaseFactor` ← `agronomy.ts:1616`; `protectedYieldFactor` ← `agronomy.ts:1716`; `frostBufferC` ← `agronomy.ts:1797`, `water-operations.ts`.
- `settledLotPriceCents` ← sell_direct/sell_spot/specialty/logistics/markets handlers (multiple).
- `transplantBonusPct` consumed in `crop-completion.ts#applyPlantCompletion` (~966) and cleared there (~1172).

## Not verifiable in this audit
- Exact generated fallback schema key sets for hand-schema-less tools (`manage_greenhouse`, `build_protected_structure`, `build_postharvest_line`, `process_harvest_lot`, `raise_transplants`, `plant_transplants`): handler reads verified; generated JSON table not expanded line-by-line and not runtime-probed.
- Any fixed-seed profitability / 365-day completion claim (GRH-01).
- Population-factor magnitude for undersized transplant batches (mechanism verified, numeric path not re-derived).
- `lat check` status (not run per constraints).

## Historical leads disposition
- GRH-01 (economics): still open — see findings.
- Prompt notes "GRH-03 fixed half (disease projected)" and "GRH-05 transplantAlerts published": both halves verified present in `manage_greenhouse status`; the remaining halves are GRH-06 (observation/settlement factor divergence) here — renumbered locally, not a contradiction.
