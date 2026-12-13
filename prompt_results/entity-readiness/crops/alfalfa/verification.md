# Alfalfa verification

**Evidence basis:** source-only. No fixed-seed run, dispatcher probe, full test suite, check chain or live
model provider was executed (overnight batch rules). Runtime behavior is **not re-probed**.

## Commands and methods

- Read the in-scope design docs (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`).
- `lat search` returned no results, so direct source reads were used.
- Read the alfalfa catalog row and hay profile, then `crop-quality.ts` (`alfalfaStandAgeFactor`,
  `alfalfaForageQuality`, `alfalfaEstablishmentFactor`, `advanceStoredCropQuality`, `harvestQualityOverlay`),
  `forage.ts` (`FORAGE_CROPS`, `forageCutBlockReason`, `beginForageCut`, `baleForage`, `advanceForageNight`),
  `crop-completion.ts`, `crop-completion-harvest.ts`, `phenology.ts`, `agronomy.ts`, `timing-curves.ts`,
  `specialty-contracts.ts`, `machine-capability.ts` and `observability.ts`.
- Re-derived every claim. Committed tests were not executed and are dated artifacts only.

## Verified (source)

- `alfalfa` is in `CROP_IDS`, loads, and has `per_cut` 5/30 C at 1,000 C-days, harvest months [5,6,8,9], null
  N credit and N reference, Aug 10-Sep 10 window, day-250 final date, 6 t/ac ceiling and 15,000¢/t price.
- 17.5 lb/ac x 200,000 seeds/lb = 3.5M planted at a 0.5 stand fraction, accepted in the 1.5-6M band.
- Hay profile 20-30 typical, 14-16 ideal, 15-18 safe, 22 severe; specialty programme `premium_alfalfa`.
- Perennial stand persists across years, resets per cut with `cutIndex`, and expires after four years.
- Stand-age factor is -8%/year with a 0.65 floor (applied in agronomy and at grading).
- Establishment factor is consumed at planting.
- +2% legume predecessor quality credit reaches an eligible successor.
- Wet baling at/above 22% is a hard refusal; wet bales carry a Night combustion draw and a sale block.
- Rain on the windrow and harvest delay reduce quality.
- Shared settlement, grade discounts, once-keyed ledger and invariants are live.

## Findings (see findings-and-fixes.md)

ALF-01 High, ALF-02 High, ALF-03 Medium, ALF-04 Medium, ALF-05 Medium, ALF-06 Medium, ALF-07 Medium,
ALF-08 Low, ALF-09 Low, ALF-10 Low, ALF-11 Low, ALF-12 Low.

## Not verified / open risks

- No runtime probe, so reachability/execution/settlement are source-traced only.
- No fixed-seed 365-day run; profitability, multi-season durability and terminal state are not demonstrated.
- The four-cut GDD arithmetic (ALF-01) and the single-cut forage path (ALF-02) are the main technical gaps.
- Crop profitability is not inferred from the scripted reference or one seed; technical support and
  economic viability are reported separately.
