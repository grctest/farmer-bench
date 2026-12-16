# Verification - root-crop storage farmer

## Recorded inputs

Seed `24`, ruleset `realism_v1`, opening `standard`, horizon 365 days, individual livestock detail. No dispatcher run, provider, `bun test` or check chain: runtime is **not re-probed**.

## Symbols confirmed in current source

| Symbol | Location |
|---|---|
| `potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality`, `harvestQualityOverlay`, `advanceStoredCropQuality`, `ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, `protectClampLot` | `src/farmbench/engine/crop-quality.ts:1264,1483-1485,2557` |
| `store_root_crop` entry and clamp admission | `src/farmbench/tools/registry/storage.ts:2784,2832-2838,3034,3063` |
| Paid `protect_clamp` action | `src/farmbench/tools/registry/storage.ts:2381` (charge `:271-332`) |
| `rootQuantityCwt`, `rootOccupancyCwt` | `src/farmbench/engine/storage-logistics.ts` |
| Single shrink caller | `src/farmbench/engine/agronomy.ts:2196`; root-unit skip noted at `src/farmbench/engine/market-system.ts:607` |
| Spot sale | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` |

## What the source establishes

- Root quality flows from harvest onto the lot and decays at Night on one path; storage requires a structure and capacity.
- Protected clamp at storage admission is caller-selected and unpriced.

## What the source cannot establish

- Profitability of a potato/sugar-beet year on a fixed seed.
- The realised NAV error from F24-01 without a run (directionally, protected vs warm multipliers are 1 vs 1.8).
