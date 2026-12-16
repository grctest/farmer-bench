# Verification - chain reaction and cross-entity propagation

## Source-derived checks performed
- Read `src/farmbench/engine/livestock-movements.ts#transferMaterialVectorExposure`, `#activeMaterialVectorEpisode`, `#migrateHerdHealthStamps`, `#appendMaterialVectorEpisode` (lines 640-803).
- Read `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` and its gate order (lines 280-754).
- Read `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` head (lines 460-549).
- Read `src/farmbench/engine/machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineBreakdownProbability`, `#repairMachine`, `#withRecomputedResale` (225-364, 440-549).
- Read `src/farmbench/engine/community.ts` donation/neighbour gates (240-419).
- Read `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#projectWeedSeedbank`, `#decayHerbicideCarryover` (1250-1379).
- Confirmed `applyBurstFromField` (water-rights.ts:1113) and `applyBurstToField` (water-rights.ts:1048) both exist; the prompt's two spellings are not anchor drift.
- Confirmed `assertFrostHarvestGateParity` (weather.ts:1528) and `frostHarvestGateForField` (water-operations.ts:777) exist.

## Replay / year-boundary assertions
- Health episodes carry absolute ordinals and survive rollover; the herdId binding does not follow replacement (F-03-01).
- Lot grade/hold/wet stamps are on the lot and follow splits through the persisted record (committed-artifact, `lat.md/crop-operations.md`).

## Explicit non-re-probed statements
- No test, lint, typecheck, `lat check`, full check, dispatcher probe or provider was run.
- All verdicts are source-derived; no runtime propagation is claimed.
