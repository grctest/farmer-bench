# Verification — barley

## Method

Source-only audit. No tests, lint, typecheck, `lat check`, dispatcher probe or live provider was
run. Every claim below is a static reading of the named symbol; none asserts runtime success.

## Source-derived checks

| Check | Expected | Found | Result |
|---|---|---|---|
| Catalog identity | `barley` in CROP_IDS and specialty/storage sets | `catalog/schemas.ts:54`, `catalog/crops.ts:219,256` | Pass |
| Planting window | Mar 20–Apr 25, opt Mar 25–Apr 10 | `catalog/data/crops/barley.json` | Pass |
| Calibrated group | barley → `spring_grain` | `timing-curves.ts:424` | Pass |
| Calibrated window | Apr 1–25, −1%/day after May 1 | `timing-curves.ts:369-374` | Pass |
| Legacy slope | Optimum Apr 15 | `timing-curves.ts:93-98` | Differs (BG-5/6) |
| Final planting day | 125 (May 5) | `timing-curves.ts:959`, void 0.7 `:1032` | Pass |
| Replant trigger | 1,040,000 / 1,224,000, day 125 | `timing-curves.ts:542-546` | Pass |
| Contract fallback | 0.8× for barley | `timing-curves.ts:1055,1111` | Pass |
| Protein band | 9–12.5% | `crop-quality.ts:1866` | Pass |
| DON reject | 50 | `crop-quality.ts:1868` | Pass |
| Malting gates | moisture > 13.5, germination < 95 reject | `crop-quality.ts:1927-1931` | Pass |
| Moisture dock | 8¢ > 13.5, 18¢ > 15 | `crop-quality.ts:2178-2192` | Pass |
| Safe storage | 12–13%, severe 15%, holding 72–120 h | `catalog/data/grain-handling.json` | Pass |
| Storage-sensitive | barley in set | `catalog/crops.ts:256-267` | Pass |
| Protein capture | any N pass recorded | only with a barley stand | Gap (BG-1) |
| Germination at sale | decay from holding days | `holdingDays` never supplied | Gap (BG-3) |
| Fusarium inoculum | host-group predecessor counts | exact crop only | Gap (BG-4) |
| Mulch gate | one identity | two identities | Gap (BG-2) |
| Zone vs whole-field timing | one curve | two curves | Gap (BG-5) |

## Replay / year-boundary assertions (source-derived)

- No annual-barley stand reset at day 365: only perennial stands clear at stand-life expiry
  (`agronomy.ts:1385-1390`, `crop-completion.ts:1815-1822`).
- Harvest summary idempotency key `fieldId:cropId:yearIndex` (`harvest-summary.ts`).
- Straw income once key `straw-bedding:other_income` (`market-sale-paths.ts:245`).
- Wet-holding clock cleared only by `clearWetClockIfDry` at catalog safe moisture
  (`drying.ts:430-451`).

## Non-re-probed statements

- Runtime dispatch of any barley tool chain: **not re-probed**.
- Seeds 2 and 3, realism_v1 zone/weather seams, 730-day rotation run: **not run**.
- Economic outcomes (premium, discounts, NAV) are derived from source constants, not observed.
