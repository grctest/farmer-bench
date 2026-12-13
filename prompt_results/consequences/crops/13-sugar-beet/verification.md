# Verification — sugar beet

## Method

Source-only audit. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run.
No claim below asserts runtime success.

## Source-derived checks

| Check | Expected | Found | Result |
|---|---|---|---|
| Catalog identity | `sugar_beet` in CROP_IDS/specialty | `catalog/schemas.ts`, `catalog/crops.ts:219` | Pass |
| Window | Mar 25–Apr 30, opt Apr 1–20 | `catalog/data/crops/sugar_beet.json` | Pass |
| Calibrated window | Apr 1–20 (DOY 91–110), 4 °C, 0.8%/day late | `timing-curves.ts:409-414` | Pass |
| Final planting | day 130 | `FINAL_PLANTING_DAYS` | Pass |
| GDD | 1550 at 4.4/30 | catalog | Pass |
| Quality bands | sugar 11–21, tare 4–20, factor 0.75–1.2 | `crop-quality.ts:254-260` | Pass |
| Grade cutoffs | US1 16/10, US2 14/14 | `crop-quality.ts:276-294` | Pass |
| Clamp multipliers | protected 1, warm 1.8, wet 2.4, frozen 3 | `crop-quality.ts:266-273` | Pass |
| Clamp hold bounds | 10–30 days, `INVALID_CLAMP_HOLD_DAYS` | `storage.ts` description/handler | Pass |
| Protect cost | 1,200¢ once | `storage.ts:274,283-345` | Pass |
| Plow marker | `sugar_beet_plow_due` | `field-history.ts:804-808` | Pass |
| Plow guard | every plant path | whole-field only | Gap (SB-1) |
| Default clamp condition | derived, not free `protected` | defaults `protected` | Gap (SB-2) |
| >1 value factor | can lift cash as documented | capped at quote | Gap (SB-3) |
| Defoliation | work-order gate/grade effect | no action exists | Gap (SB-4) |

## Replay / year-boundary assertions (source-derived)

- Annual sugar beet is not reset at day 365; only `per_cut` stands clear at stand-life expiry.
- `plowRequiredNext` persists until a completed till.
- Clamp `storageLossPct` is monotone; sugar/tare updates are absolute functions of elapsed days.
- Harvest summary key `fieldId:cropId:yearIndex`; protect clamp is idempotent.

## Non-re-probed statements

- Any sugar-beet tool chain at the dispatcher: **not re-probed**.
- Seeds 2/3, 730-day rotation, `realism_v1` frost/zone seams: **not run**.
- Prices, value factors and NAV effects are source-derived, not observed.
