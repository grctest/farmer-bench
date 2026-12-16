# Verification — winter wheat

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, **730 days for harvest/year-boundary**, `realism_v1` for winter survival. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `winter_wheat.json` → 1650 GDD at 0/25 C, `vernalization_included: true`, plant Aug 25–Oct 5 (opt Sep 1–20), harvest Jul 5–20 `year_offset 1`, 80 bu/ac, 600¢/bu, 1.35M seeds/ac, 0.85 stand, N ref 90, flags `stubble_crop,storage_sensitive,straw_yielding`; 60 lb/bu, safe 12–13.5%, severe 16% (`grain-handling.json`).
2. Vernalization [source-verified]: `VERNALIZATION_REQUIRED_CHILLING_HOURS = 600` (`src/farmbench/engine/phenology.ts:201`), `vernalizationProgress:1063`, `vernalizationSatisfied:1085`.
3. Cross-year horizon [source-verified]: `HARVEST_HORIZON_REQUIREMENTS = { winter_wheat: 730 }` (`src/farmbench/engine/run-config.ts:96-98`); `requiredHarvestHorizonDays` (`run-config.ts:101-109`); `harvestHorizonDaysForCrop` (`src/farmbench/tools/registry-work-order-harvest.ts:195-199`); planting warning (`registry-work-order-planting.ts:2219-2227`).
4. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`; unharvested markers only pumpkin/dry bean (`field-history.ts:689`).
5. Straw [source-verified]: `straw_yielding` flag read at `src/farmbench/engine/crop-completion-harvest.ts:1627-1629`; `straw-bedding` lot minted at 574-585; `strawIncomeOnceKey` (`market-sale-paths.ts:249`).
6. Contract fallback [source-verified]: `winter_wheat` in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1042-1049`); `CONTRACT_FALLBACK_FACTOR = 0.8` (1111); `contractSettlementMode` (1102).

## Replay and year-boundary assertions (to run when authorized)

- Snapshot immediately before/after day 365: diff stand stage, `vernalizationHours`, work orders, inventory, ledger and NAV → no reset or double post.
- Warm-autumn control: vernalization never completes → flowering gate holds through year two.
- 730-day harvest: grain and straw settle exactly once; grain-only vs grain+straw cannot double count.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and the 730-day run were not executed.
