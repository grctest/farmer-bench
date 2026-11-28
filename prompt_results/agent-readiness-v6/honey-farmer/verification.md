# Verification — honey farmer

**Audit date:** 2026-11-28. **Method:** source-first re-derivation from current `src/farmbench/**`, current non-test `lat.md/*.md`, `README.md` and `CHANGELOG.md`; prior reports used only after current findings were formed.

## Evidence classes
- **source-verified** — direct current-source read with cited symbol.
- **committed-artifact** — dated published reference.
- **runtime-probed** — none (no operator authorization).
- **historical** — prior audit only.

## Recorded settings
Seed 1, `standard` ruleset, apiary-enabled opening state, 365-day horizon.

## Verified this run
- Registration: `tools/livestock/apiary.ts#apiaryToolEntries` (one `manage_bees`), `tools/livestock/bees.ts#beesToolEntries`, `registry-livestock-bees.ts`, `registry-apiary-contracts.ts`, `registry-apiary-harvest.ts`, `registry-apiary-upkeep.ts`, `registry-livestock-bees-actions.ts`, `registry-livestock-bees-storage.ts`.
- Engine: `bees.ts#createApiarySystem/#updateColony/#pollinationFactor/#effectiveHives/#requiredHivesPerAcre/#resolveHoneyOversupply/#deriveSplitReady/#deriveWinterRisk`; `apiary-quality.ts#assessHiveSiting/#geographyForageFactor/#bloomBonusForField/#harvestCapacity/#honeyGrade/#extractionLabour`; `calibrated-livestock.ts#APIARY_BLOOM_CALENDAR/#CALIBRATED_APIARY`.
- Sale gates: `food-safety.ts#apiarySaleBlocked/#honeyLotHoldUntilTick`, `buyer-standing.ts#getBuyerStanding`, `market-sale-paths.ts#settledLotPriceCents`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`.
- Invariants: `state/invariants-livestock.ts#assertApiaryContracts`, `observe.ts#buildObservation`.
- HNY-04 and HNY-05 confirmed resolved; HNY-03 partial (ignored-arg echo added); HNY-01/02 remain.

## Not run
No `bun test`, full check chain, live model, or dispatcher run. No runtime-probed claims.

## Scope guardrails honoured
Cattle/poultry/greenhouse/crop-sale trees excluded except pollination/bloom seams; worker/extraction labour treated only as cost/capacity.
