# Verification — cover mix

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 seedbank/year-boundary), `realism_v1` for zone/frost seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `cover_mix.json` → 750 GDD at 0/25 C, interseed Sep 1–Oct 5, 70/16/7 lb/ac components, 0.6 stand, N credit 38, `base_price: null`, `soil_service_credit_cents_ac: 5000`, `interseed_allowed: true`.
2. Intercrop mechanics [source-verified]: `plantIntercrop` (`src/farmbench/engine/intercropping.ts:157`), `grazeCoverCrop` (250), `terminateIntercrop` (427), `coverTerminationReady` (478), `intercropFactor` (494), `intercropAlerts` (510); constants `MAX_GRAZING_RECORDS:85`, `INTERCROP_MIN_TERMINATION_AGE_DAYS:88`, `FORAGE_KG_PER_HEAD_DAY:91`, `MANURE_KG_PER_HEAD_DAY:94`, `MIN_COVER_FORAGE_KG_HA:97`.
3. Soil legacy [source-verified]: `coverCropNitrogenCredit` (`src/farmbench/engine/soil.ts:960`), residue-fate factors (986-1008), `advanceWeedSeedbank`.
4. Service credit [source-verified]: `soilServiceCreditCents` (`src/farmbench/engine/scoring.ts:1157-1174`) deduplicates postings by memo for idempotency per field-year.
5. No-sale guard [source-verified]: `harvestToInventory` refuses cover-crop/null-price at the lot-mint choke point (`src/farmbench/engine/harvest.ts` ~810); `unsellableCropRefusal` (`src/farmbench/engine/market-sale-paths.ts:144`); `isCatalogCropId` (`src/farmbench/catalog/schemas.ts:92`).

## Replay and year-boundary assertions (to run when authorized)

- Terminate twice / replay: service credit posted once (memo dedupe).
- Attempt sale/donation of a cover lot: zero cash at every outlet, no lot minted.
- Never terminate, roll over: stand persists and blocks follower; record whether a marker exists.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
