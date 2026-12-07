# Verification — root-crop storage specialist

## Fixed setup

- seed: 42
- rulesetId: current ruleset (not enumerated by a run)
- opening scenario: "standard diversified farm"
- horizon: 365 days
- runtime: **not re-probed** (no dispatcher probe authorized; no model provider, tests, check chain, or lat CLI run)

## What was verified (source-verified)

- Root seed products exist: `seed-potato`, `seed-sugar_beet` (`catalog/data/products/seed.json:182,198`).
- Potato catalog yield unit `cwt/ac`, sale unit `cwt`; `root_crop` flag (`catalog/data/crops/potato.json:61,66,72`; sugar_beet.json:72).
- Root handling profiles for potato and sugar beet (`handling_class: root`) in `catalog/data/grain-handling.json:182-201,270`.
- `store_root_crop` registration and handler; capacity in cwt via `rootQuantityCwt`/`rootOccupancyCwt`; auto-creation/funding of a root structure.
- Night single-writer: `agronomy.ts:2139` calls `advanceStoredCropQuality`; `market-system.ts:505` explicitly skips root weight units, avoiding a second shrink.
- Caller-trusted clamp regime (F24-01), caller cellar conditions (F24-02), default hold refusal (F24-03), wrong enabling tool (F24-04), occupancy unit handling (F24-05).
- Harvest quality overlay has live callers (`crop-completion-harvest.ts:667`, `crop-zone-commit.ts:462`, `forage.ts:1057`).

## What was not verified

- No 365-day run; no dispatcher validation/normalization probe.
- Actual profitability of a potato/sugar-beet enterprise.
- Whether the opening scenario's structures/cash let a root store be created on day 1.
- Exact catalog safe-band values for root temperature/RH (only that `configure_root_store` validates against them).

## rg / grep queries used

- `export function (potatoBlightQuality|potatoCureOutcome|sugarBeetQuality|harvestQualityOverlay|advanceStoredCropQuality|rootQuantityCwt|rootOccupancyCwt|...)` over `src/farmbench/**/*.ts`
- `store_root_crop|build_root_storage|storageToolEntries|TOOL_ARG_KEYS_BY_NAME`
- `advanceStoredCropQuality|advanceStoragePestsNight|applyCoStoredRiskIndexesNight`
- `"crop_id": "(potato|sugar_beet)"|handling_class|storability|root` in `catalog/data/grain-handling.json`
- `"id": "seed-(potato|sugar_beet)"` in `catalog/data`
- `findOrCreateRootStructure|protectClampLot|clampCondition|frostProtection`

## Evidence summary

- source-verified: 6 findings (2 High, 2 Medium, 2 Low).
- committed-artifact: none used.
- runtime-probed: none.
- historical: prior finding F24-01 was treated as a lead only; it reproduces in current source at `storage.ts:2252-2258,2451`.
