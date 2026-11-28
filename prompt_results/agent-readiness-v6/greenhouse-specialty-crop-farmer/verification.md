# Verification — greenhouse / protected high-value crop farmer

**Audit date:** 2026-11-28. **Method:** source-first re-derivation from current `src/farmbench/**`, current non-test `lat.md/*.md`, `README.md` and `CHANGELOG.md`; prior reports used only after current findings were formed.

## Evidence classes
- **source-verified** — direct current-source read with cited symbol.
- **committed-artifact** — dated published reference.
- **runtime-probed** — none (no operator authorization).
- **historical** — prior audit only.

## Recorded settings
Seed 1, `standard` ruleset, crop-enabled opening state with protected structure, 365-day horizon.

## Verified this run
- Climate: `greenhouse-climate.ts#enableGreenhouseClimate/#setGreenhouseClimate/#advanceGreenhouseNight/#scoutGreenhouse/#greenhouseDiseaseFactor`, `tools/registry/greenhouse.ts#greenhouseToolEntries`, `labor-system.ts:698`.
- Structure: `protected-cultivation.ts#buildProtectedStructure/#advanceProtectedNight/#protectedYieldFactor/#frostBufferC`, `automation.ts:636`, `scheduler/index.ts#runScheduler`, `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`.
- Transplants: `transplants.ts#raiseTransplants/#useTransplantBatch/#transplantAlerts`, `registry-work-order-planting.ts#createPlantingWorkOrder`, `crop-completion.ts#applyCropWorkOrderCompletion`, `registry/greenhouse.ts:227`.
- Postharvest/sale: `postharvest.ts#buildPostharvestLine/#processHarvestLot`, `market-sale-paths.ts#settledLotPriceCents`, `tools/registry/market-channels.ts#marketChannelsToolEntries`, `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`.
- Invariants: `state/invariants-extra.ts#assertGreenhouseState`, `observe.ts#buildObservation`, `observe-views.ts:1941–1951`.
- GRH-03/GRH-05 partially resolved; GRH-01/02/04 remain.

## Not run
No `bun test`, full check chain, live model, or dispatcher run. No runtime-probed claims.

## Scope guardrails honoured
Livestock/apiary/generic grain marketing/land expansion excluded except as input/capital sources; home life and succession excluded.
