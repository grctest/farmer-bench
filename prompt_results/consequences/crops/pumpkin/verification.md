# Verification — pumpkin

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 year-boundary), `realism_v1` only for frost/humidity seams. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `pumpkin.json` → 1100 GDD at 10/32 C, plant May 10–Jun 10 (opt May 15–30), hand-pick Oct 1–20, 25,000 lb/ac, 4¢/lb, 1.5 lb/ac seed, 0.85 stand, N ref 100, `strong` pollination, flag `pollination_dependent`; produce holding 168–336 h (`grain-handling.json`).
2. Unharvested carry-over [source-verified]: `UNHARVESTED_HISTORY_MARKERS.pumpkin = 'unharvested_pumpkin'` (`src/farmbench/engine/field-history.ts:691`); penalty 0.06/marker, floor 0.82 (733-736); consumed by `unharvestedCarryoverFitnessFactor` (745) via `applyPlantCompletion`.
3. Frost/chill/holding [source-verified]: `pumpkinFrostInjuryPct` (`src/farmbench/engine/crop-quality.ts:2166`); `PUMPKIN_CHILLING_INJURY_MAX_C = 10` (789); chilling stamp (832-840); `produceHoldingLoss` callers (`src/farmbench/tools/registry/storage.ts:3145`, overlay at `crop-quality.ts:1415`); `postharvestProduceGrade` (`src/farmbench/engine/postharvest.ts:651`).
4. Contract gate [source-verified]: `pumpkin` in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1042-1064`) and `CONTRACT_SALE_STRICT_CROPS` (1069-1072); `contractSaleRefusal` refusal at `src/farmbench/engine/market-sale-paths.ts:118-132` with `sign_forward_contract`.
5. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`.

## Replay and year-boundary assertions (to run when authorized)

- Omit hand-pick, roll to year 2: assert `unharvested_pumpkin` marker and successor fitness `< 1`.
- Hold a lot below 10 °C for 7 days: assert chilling share > 0 and grade drops at every outlet.
- No contract: assert the sale is refused with `NO_CONTRACT` and the enabling tool, not silently discounted.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
