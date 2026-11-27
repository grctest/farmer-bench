# Verification — Sugar beet (sugar_beet)

All checks below are **source-verified** direct reads of the current repository. No runtime probe was run, so no success path is claimed.

## Symbols verified present and wired

- `catalog/schemas.ts:43-61` CROP_IDS includes `sugar_beet`; `:82` CropIdSchema derives from it.
- `catalog/crops.ts:15-43` loadCropCatalog reads one JSON per crop and validates filename-ID agreement; `:92-132` parseCropCatalog runs GDD/unit/seed/flower checks.
- `catalog/data/crops/sugar_beet.json:2-103` name 'Sugar beets', 4.4/30 C, 1550 C-days season, planting 3/25-4/30 (optimum 4/1-4/20), 55,000 seeds/ac, 0.65 stand, 34 L/ha, harvest 9/20-11/15, 35 t/ac, 4,800c/t cooperative_contract, N reference 150, root_crop flag.
- `catalog/seed-populations.ts:46,83,158-162` sugar-beet 55,000 seeds/lb and 30,000-100,000 acceptance band; `:224-260` seedPopulationForCrop is called by assertSeedPopulations at load.
- `engine/specialty-contracts.ts:638` SPECIALTY_PROGRAMME_TERMS exists with multiple consumers (`:556,597,973,987,1045,1074,1132`).
- `engine/crop-quality.ts:240-246` SUGAR_BEET_QUALITY_BANDS sugar 11-21%, tare 4-20%, factor 0.75-1.2; `:263-295` grade and value factor from measured values; `:307-339` sugarBeetQuality computes sugar/tare/grade/factor.
- `engine/crop-quality.ts:253-260` clamp multipliers protected 1 / warm 1.8 / wet 2.4 / frozen 3; `:1005-1278` advanceStoredCropQuality decays sucrose, raises tare and regrades a sugar-beet lot.
- `engine/agronomy.ts:1597-1613` Night phase calls advanceStoredCropQuality and applyRootFrostExposure with state weather.
- `engine/timing-curves.ts:101-109` PLANTING_SLOPES sugar_beet optimum day 100, 0.002/0.008 loss, 4 C gate; `:914` FINAL_PLANTING_DAYS sugar_beet 130; `:991-1036` CONTRACT_GATED_CROPS and 0.8 fallback.
- `engine/scheduler/machine-capability.ts:756-775` root crops require a bound scoped lifter/header; `tools/registry/machinery.ts:147-149` maps beet_defoliator_lifter to sugar_beet.
- `engine/market-sale-paths.ts:205-290` settledLotPriceCents ignores caller price inputs and caps cash at graded market quote.
- `engine/state/invariants-extra.ts:232-270` assertDiversifiedState bounds energy, not crop lots; graded-lot invariants live in assertHistoryAndGradedLots.

## Stale, absent or mis-cited symbols

- No absent crop id: the prompt's premise that these entities may be missing applies only to the two flower prompts; sugar_beet is present since the catalog has 17 ids.
- `crop-quality.ts#sugarBeetStorability` and `#rootHoldingDays` exist but are not exported (SB-02).
- `observe.ts#solarMjToday` (cited in energy prompts) actually lives in `engine/observe-views.ts:1845`; not used for sugar-beet claims here.

## Not verified

- No fixed-seed dispatcher run, no Night/tick execution, no live model provider.
- No claim that a ledger/NAV posting succeeds at runtime; only that callers and invariants exist in source.
- `lat check` was not used to validate this audit's claims; `lat.md/` was read but not modified.
