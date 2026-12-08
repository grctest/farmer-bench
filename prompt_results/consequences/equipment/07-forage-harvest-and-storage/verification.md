# Verification

## Run identity

seed 42, `standard`, "standard diversified farm", 365 days (730 recommended), observability full, livestock herd, perturbation baseline, difficulty standard, stance pragmatist. **Runtime not re-probed.**

## Verified (source-verified)

- `src/farmbench/engine/forage.ts`: `FORAGE_COMBUSTION_MAX_LOSS_SHARE` (`:154`), `WET_BALING_SEVERE_MOISTURE_PCT` (`:157`), `advanceForageNight` (`:680`), `forageBaleQualityFactor` (`:889`), `forageCutWindow` (`:1208`), `applyForageWorkOrderCompletion` (`:1223`), `testForageLot` (`:1329`), `forageAlerts` (`:1595`).
- `src/farmbench/engine/infrastructure-assets.ts`: `applyStorageCombustionNight` (`:2793`) called at `:3289`.
- Catalog ids in `src/farmbench/catalog/data/equipment.json`: `baler_hay_equipment:385`, `roller:555`, `mulcher:582`, `forage_cutter:717`.

## Not verified

- No run; no dispatcher probe.
- Roller/mulcher misuse chains, herd-ration propagation, 730-day cover/weed legacy, dual-hook replay idempotency.
- `cleanStorageStructure` reachability (dead helper).

## Queries

- `export (function|const) (FORAGE_CROPS|forageCutWindow|applyForageWorkOrderCompletion|... )` over `engine/forage.ts`.
- `FORAGE_STORAGE|FORAGE_STORAGE_CAPACITY_KG|isForageStorageId` over `engine/forage-constants.ts`.
- `cleanStorageStructure|serviceDryer|...` over `src/farmbench`.

## Evidence summary

source-verified: catalog ids, Night combustion/rot, cut window, bale/test seams. runtime-probed: none. historical: none.

## Enhancement pass

Re-verified (source-verified, no runtime probe):

- `forage.ts` read in full (1,650 lines): cut block/begin cut, curing, Night spoilage
  and combustion, bale minting/storage gate, test ordering and RFV revaluation,
  feed-budget closure, alerts.
- `forage.ts:154, 157, 680, 1208, 1223, 1329` still own the cited symbols;
  `advanceForageNight` is called from `labor-system.ts:502`, and
  `applyForageWorkOrderCompletion` from `crop-operations.ts:1584`.
- `infrastructure-assets.ts:2103` (`cleanStorageStructure`), `:2793`
  (`applyStorageCombustionNight`), `:3289` (Night call): no caller for the cleanup.
- Catalog ids re-checked in `equipment.json` (`baler_hay_equipment`, `roller`,
  `mulcher`, `forage_cutter`).

Could not re-verify: roller/mulcher misuse chains, 730-day cover/weed legacy and
dual-hook replay idempotency; these need a run that is not authorized.

Queries used: `cleanStorageStructure|applyStorageCombustionNight`,
`forageCutWindow|applyForageWorkOrderCompletion|advanceForageNight|testForageLot|WET_BALING_SEVERE_MOISTURE_PCT|FORAGE_COMBUSTION_MAX_LOSS_SHARE`,
`consumeInventoryQuantity`, `cashCents` in `invariants.ts`.

Evidence-class summary: all enhancement claims source-verified; runtime not
re-probed (seed 42, standard, "standard diversified farm", 365 days).
