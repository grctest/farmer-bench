# Verification — alfalfa

## Method

Source-only audit. No tests, lint, typecheck, `lat check`, dispatcher probe or provider was run.
No claim below asserts runtime success.

## Source-derived checks

| Check | Expected | Found | Result |
|---|---|---|---|
| Catalog identity | `alfalfa` in CROP_IDS/specialty | `catalog/schemas.ts`, `catalog/crops.ts:219` | Pass |
| Window | Aug 10–Sep 10 | `catalog/data/crops/alfalfa.json` | Pass |
| Final planting | day 250 | `FINAL_PLANTING_DAYS` | Pass |
| GDD basis | per cut, 1000 at 5/30 | catalog | Pass |
| Harvest months | [5,6,8,9], 4 cuts | catalog, `crop-completion.ts:1094-1095` | Pass |
| Stand life | 4 years then clears at day 365 Night | `crop-completion.ts:1156`, `agronomy.ts:1385-1390` | Pass |
| Establishment late clock | Jan-based 250 | run day supplied | Gap (AL-1) |
| Age factor application | once | daily + harvest | Gap (AL-2) |
| Age floor | 0.65 reachable | min 0.76 in life | Gap (AL-3) |
| Thinning | persisted population decline | none | Gap (AL-4) |
| Forage bands | target 18%, safe 15–18, severe 22 | `forage.ts`, `grain-handling.json` | Pass |
| Contract fallback | 0.8× for alfalfa | `timing-curves.ts:1062,1111` | Pass |
| Grade discounts | US2 2%, sample 15% | `grade-discounts.ts` | Pass |
| Base price | 15,000¢/t | catalog | Pass |
| Perennial NAV | remaining life × annual return, capped by establishment cost | `crop-valuation.ts:75-100` | Pass |

## Replay / year-boundary assertions (source-derived)

- Stand survives day 365 unless `yearIndex − plantingYear + 1 >= 4`; `plantingYear` unchanged.
- A cut resets stage/GDD/cutIndex and clears quality history; it does not destroy the stand.
- Hay lots and `storageQuality` persist; forage lots have bounded retention and monotone ids.
- Harvest summary key `fieldId:cropId:yearIndex`.

## Non-re-probed statements

- Any alfalfa tool chain at the dispatcher: **not re-probed**.
- Seeds 2/3, a multi-year 730+ day run, `realism_v1` weather/seams: **not run**.
- Prices, NAV and stand-value effects are source-derived, not observed.
