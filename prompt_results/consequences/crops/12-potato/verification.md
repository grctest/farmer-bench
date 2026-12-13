# Verification — potato

## Method

Source-only audit. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run.
No claim below asserts runtime success.

## Source-derived checks

| Check | Expected | Found | Result |
|---|---|---|---|
| Catalog identity | `potato` in CROP_IDS/specialty | `catalog/schemas.ts:54`, `catalog/crops.ts:219` | Pass |
| Window | Mar 25–May 5, opt Apr 5–25 | `catalog/data/crops/potato.json` | Pass |
| Calibrated window | Apr 5–25 (DOY 95–115), 7.2 °C, 0.8%/day late | `timing-curves.ts:395-403` | Pass |
| Final planting | day 140 | `FINAL_PLANTING_DAYS` potato entry | Pass |
| Machine scope | `potato_planter_4row`/`potato_harvester_2row` scope `["potato"]` | `equipment.json`, `headerCoversCrop` | Pass |
| Blight profile | potato late blight, 7.2/29, 320 DD, 10 h wetness | `pests.ts` | Pass |
| Cure storability clamp | 0.45–0.95, loss 1–12%/30d | `crop-quality.ts:180-200` | Pass |
| Cellar rot clamp | 0–60% | `crop-quality.ts:1214` | Pass |
| Clamp condition multipliers | protected 1, warm 1.8, wet 2.4, frozen 3 | `crop-quality.ts:266-273` | Pass |
| Protect cost | 1,200¢, once | `storage.ts:274,283-345` | Pass |
| Outlet matrix | processor/food_hub/direct_csa | `crop-quality.ts:2364-2370` | Pass (advisory only, PT-4) |
| Potato holding window | long-term storage | 11 days from temporary holding | Gap (PT-2) |
| Plow guard | every plant path | whole-field only | Gap (PT-1) |
| Contract story | one mode | fallback vs no_contract | Gap (PT-3) |

## Replay / year-boundary assertions (source-derived)

- Annual potato stand is not reset at day 365; only `per_cut` stands clear at stand-life expiry.
- `plowRequiredNext` persists until a completed till (`crop-operations.ts:1989-2002`).
- Harvest summary key `fieldId:cropId:yearIndex`; clamp protection refuses a second paid call.
- Cellar `storageQuality.storageLossPct` is monotone.

## Non-re-probed statements

- Any potato tool chain at the dispatcher: **not re-probed**.
- Seeds 2/3, 730-day rotation, `realism_v1` zones/weather: **not run**.
- Prices, discounts and NAV effects are source-derived, not observed.
