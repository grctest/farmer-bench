# Verification — cover mix

Runtime behavior: **not re-probed**. No dispatcher probe was authorized, and no tests, lint, typecheck, `lat check` or provider was run.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Catalog truth | Read `src/farmbench/catalog/data/crops/cover_mix.json` | Window Sep 1–Oct 5; `interseed_allowed: true`; 70/16/7 lb/ac; GDD 750 at 0/25 °C; N credit 38 lb/ac; `base_price: null`; service credit 5,000¢/ac. |
| Interseed path is live | `intercroppingToolEntries` order 151 → `plantIntercrop` | Registered; no window gate. |
| Termination paths | `terminateIntercrop`; `applyCoverTermination`; `terminateZoneCover` | Three paths; service credit only on the field-level whole-field path. |
| Biomass scaling | `crop-operations.ts:1462-1472` vs `intercropping.ts:459` | Whole-field scales by biomass; intercrop does not. |
| Grazing preconditions | `grazeCoverCrop` `intercropping.ts:273-341` | Refuses without seam/stand, herd, head, ruminant, rest interval, or above 800 kg/ha. |
| Weed seedbank | `advanceWeedSeedbank` `soil.ts:1249`; grep for callers with `escaped: true` on cover | No cover escape caller; only `×0.85` suppression on whole-field termination. |
| No sale | `harvestToInventory` `harvest.ts:813-819` | Throws `UNSELLABLE_CROP` for `cover_crop` handling class or null base price. |
| Service credit once | `applyCoverTermination` watermark; `soilServiceCreditCents` memo dedupe | Once per field-year on the whole-field path. |
| Follower effects | `refinedRotationQualityFactor` `crop-quality.ts:665-668`; `rotationWeedPressure` `:1727` | `×1.02` quality, `-0.05` weed pressure when the last crop was `cover_mix`. |

## Replay / year-boundary assertions (source-derived, not executed)

- A replayed `terminate_cover` completion sees the `(cover_mix, yearIndex)` history row and does not post a second service credit.
- An unterminated intercrop seam survives day 365 with its original `plantedYearIndex`; no reset, no seedbank increment, no planting-delay state.
- A new crop year can post a new service credit because the watermark is per `yearIndex`.

## Explicit non-re-probed statements

- Dispatcher success of every traced path is **not** asserted; only source reachability is proven.
- No ledger/NAV numbers were produced by a run; all arithmetic is source-derived.
- Zone (`realism_v1`) frost seams were traced statically; no weather run was executed.
