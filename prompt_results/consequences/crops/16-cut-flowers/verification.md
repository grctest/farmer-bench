# Verification (cut flowers)

Runtime behavior is NOT re-probed in this audit. No dispatcher probe was run (no operator authorization); no tests, lint, typecheck, `lat check`, full check chains or live providers were executed. Every material claim below is source-verified (read with a live caller) or committed-artifact (catalog/config pin); nothing is runtime-probed and prior reports are treated as historical leads only.

## Source checks performed

- Read `src/farmbench/catalog/data/crops/cut_flowers.json`, `catalog/crops.ts`, `catalog/schemas.ts`, the flower engine (`flower-contract`, `flower-quality`, `flower-enterprise`, `crop-zones`, `crop-completion`), `lat.md/*.md` non-test docs, root `README.md`/`CHANGELOG.md`.

- Grepped and read every cited symbol; `cut_flowers` confirmed as `FLOWER_CROP_IDS` member, never a plain `CROP_ID` consumer path.

- Frost: `FROST_CROP_HARDINESS_C` carries `cut_flowers: 2` with provisional disclosure in `FROST_HARDINESS_PROVISIONAL_CROP_IDS` — estimate stated, no threshold invented.

- Rotation: `ROTATION_PATHOGEN_HOST_GROUPS` maps `cut_flowers: 'sclerotinia'`; consumed by `rotationPathogenPressure`.

- Settlement: `settleFloristDemand` resolves `effectiveSaleGrade` per lot from `persistedFlowerSaleGrade` (failed holding → cull) and prices each taken bunch through `settledLotPriceCents`; book value capped at the grade-adjusted quote.

- Disposal: `disposeFlowerLot` gated on `persistedFlowerSaleGrade === 'cull'` at three registry call sites (value-added-processing, community, market-channels).

## Year-boundary assertions (day 365 / 730, source-derived, not probed)

- Cut counter, rotation history, failed stands, cull grades, demand-settlement keys and cooler stamps survive day 365/730; no silent reset of counter, history, grades, settlements or lot decay.

- The annual stand terminates; the new year requires reseed at full cost while inheriting rotation history.

## Replay / idempotency assertions (source-derived, not probed)

- Duplicate cut completion, demand-settlement retry (`ALREADY_SETTLED` once-per key), cooler re-entry, reflection replay and year rollover cannot double-post bunches, revenue or NAV.

- Demand over-cap refused (`CAPACITY_EXCEEDED`); cull-only inventory refused (`QUALITY_REFUSED`); bushel outlets refuse bunches (`NON_BUSHEL_LOT_CODE`).

## Symbols verified at live callers

- `src/farmbench/catalog/schemas.ts#FLOWER_CROP_IDS`

- `src/farmbench/engine/flower-contract.ts#flowerCutWindowAllows`

- `src/farmbench/engine/flower-contract.ts#flowerHarvestReady`

- `src/farmbench/engine/crop-zones.ts#flowerCutCycleForYear`

- `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`

- `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`

- `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`

- `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`

- `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`

- `src/farmbench/engine/water-rights.ts#FROST_HARDINESS_PROVISIONAL_CROP_IDS`

- `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS`

- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`

- `src/farmbench/engine/flower-enterprise.ts#disposeFlowerLot`

- `src/farmbench/engine/flower-enterprise.ts#floristDemandCapBunches`

- `src/farmbench/tools/registry/storage.ts#holdFlowers`

- `src/farmbench/engine/ledger.ts#postLedgerEntry`

- `src/farmbench/engine/scoring.ts#computeNav`

## Run identity

Run identity: seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730-day for rotation/year-boundary, `realism_v1` for zone/frost seams). Runtime NOT re-probed: no dispatcher probe, no tests, no lint/typecheck, no `lat check`, no full checks, no providers.

## Explicitly unverified items

- Dispatcher success paths (no probe authorized); lot-level cooler-occupancy stamp caller (F-CF-01); dedicated rollover caller pin (F-CF-02).
