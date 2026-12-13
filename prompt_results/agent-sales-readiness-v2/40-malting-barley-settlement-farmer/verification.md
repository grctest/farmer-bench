# Verification - 40 malting-barley settlement farmer

## Method

- Source-only audit. Runtime **not re-probed** (no dispatcher probe, no seeded
  run, no live model provider), per `prompt_results/_rerun/RULES.md`.
- Read `README.md`, `lat.md/marketing-channels.md`,
  `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/catalog-domains.md`
  and `lat.md/compliance-trade.md` (specialty section), plus the cited source
  files.
- Live caller chains traced:
  - `maltingBarleyQuality` -> harvest (`src/farmbench/engine/crop-completion-harvest.ts:774`)
    and shared refusal (`src/farmbench/engine/crop-quality.ts:2338`).
  - `maltingContractClaimStatus` -> `settle_specialty_contract`
    (`src/farmbench/tools/registry/markets-specialty.ts:1468`).
  - `maltingBarleySettlementCents` -> `markets-specialty.ts:1555` and
    `src/farmbench/tools/registry/logistics.ts:1831`.
  - `MALTING_PREMIUM_CENTS_PER_BU`/`MALTING_FEED_DISCOUNT_CENTS_PER_BU`
    (`src/farmbench/engine/market-sale-paths.ts:709-710`) -> both call sites.
  - Harvest report protein/germination -> `crop-completion-harvest.ts:1380-1387`.
- Every finding cites a file/symbol pair and caller chain; probe expectations
  are source-traced because no probe ran.

## Environment

- No Input/output error (EIO) was encountered on any path in this prompt.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence limits

- The cash delta between in-spec and out-of-spec lots was not measured at
  runtime; `07-probe.md` records the expected arithmetic and the probe to run.
- Storage-decay interaction with the claim is traced through
  `advanceStoredCropQuality` and `cropQualityRefusal`, not executed.
