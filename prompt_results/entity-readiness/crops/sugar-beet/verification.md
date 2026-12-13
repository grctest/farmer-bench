# Sugar beet verification

**Evidence basis:** source-only. No fixed-seed run, dispatcher probe, full test suite, check chain or live
model provider was executed (overnight batch rules). Runtime behavior is **not re-probed**.

## Commands and methods

- Read the in-scope design docs (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`).
- `lat search` returned no results, so direct source reads were used.
- Read the sugar-beet catalog row and root profile, then `crop-quality.ts` (`sugarBeetQuality`,
  `sugarBeetStorability`, `rootHoldingDays`, `harvestQualityOverlay`, `advanceStoredCropQuality`,
  `protectClampLot`, `applyRootFrostExposure`), `storage.ts` (`store_root_crop`, `protectClampPaid`),
  `market-sale-paths.ts`, `timing-curves.ts`, `community.ts`, `crop-zone-commit.ts`, `crop-zones.ts` and
  `observability.ts`.
- Re-derived every claim. Committed tests were not executed and are treated as dated artifacts only.

## Verified (source)

- `sugar_beet` is in `CROP_IDS`, loads, and has the documented GDD (4.4/30, 1,550), window (Mar 25-Apr 30),
  harvest window (Sep 20-Nov 15), 35 t/ac ceiling, 4,800¢/t contract estimate and 150 lb/ac N reference.
- 55,000 seeds/ac x 0.65 stand = 35,750 final stand, inside the 30,000-100,000 band; FS25 34 L/ha is advisory.
- `root_crop` gates clamp storage; `sugar_beet` is contract-discounted and specialty; final planting day 130.
- The 4 C gate, calibrated Apr 1-20 window, crusting, replant trigger, frost harvest gate and frost
  protection action are wired.
- `beet_defoliator_lifter` is enforced through the root-crop harvest gate; a generic harvester is refused.
- `sugarBeetQuality` publishes 11-21% sugar, 4-20% tare, US No.1/No.2/sample and a 0.75-1.2 value factor;
  tare reduces harvested quantity; storability and sugar/tare persist on the lot.
- Clamp storage prices temperature/RH/condition/ventilation, decays sugar and raises tare nightly, and
  charges frost exposure to unprotected lots.
- Shared settlement, grade discounts, once-keyed ledger and invariants are live.

## Findings (see findings-and-fixes.md)

SGB-01 High, SGB-02 High, SGB-03 Medium, SGB-04 Low, SGB-05 Low, SGB-06 Low, SGB-07 Low.

## Not verified / open risks

- No runtime probe, so reachability/execution/settlement are source-traced only.
- No fixed-seed 365-day run; profitability, second-season durability and terminal state are not demonstrated.
- The value-factor cap (SGB-01) and the zoned root unit (SGB-02) are the main technical gaps.
- Crop profitability is not inferred from the scripted reference or one seed; technical support and
  economic viability are reported separately.
