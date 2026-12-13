# Potato verification

**Evidence basis:** source-only. No fixed-seed run, dispatcher probe, full test suite, check chain or live
model provider was executed (overnight batch rules). Runtime behavior is **not re-probed**.

## Commands and methods

- Read the in-scope design docs (non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md`).
- `lat search` returned no results, so the audit fell back to direct source reads.
- Read the potato catalog row, potato grain-handling profile, and the potato-specific paths in
  `crop-quality.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `storage.ts`, `market-sale-paths.ts`,
  `machine-capability.ts`, `pests.ts`, `timing-curves.ts`, `community.ts`, `markets-specialty.ts` and
  `observability.ts`.
- Re-derived each claim. The committed `tests/unit/entity-readiness/crops-potato.test.ts` and the two
  equipment tests were not executed; they are dated artifacts, not proof of current behavior.

## Verified (source)

- `potato` is in `CROP_IDS`, loads, and has the documented GDD, windows, 550 cwt/ac ceiling, 1,200¢/cwt
  reference and 200 lb/ac N reference.
- 2,200 lb/ac seed pieces x 8 seeds/lb = 17,600 planted pieces/ac, within the 8,000-40,000 band, null final
  stand; FS25 3,733 pieces/ha is advisory only.
- `root_crop` gates root storage; `potato` is in `CONTRACT_DISCOUNTED_CROPS`, `CONTRACT_SALE_STRICT_CROPS` and
  `SPECIALTY_CROP_IDS`; final planting day is 140.
- Replant trigger (10,560 / 17,600 by day 125), calibrated Apr 5-25 window at a 7.2 C gate, crusting, ET
  deficit (Ky 1.1 / 1.25), hail, blight pressure and the blight protectant window are wired.
- Whole-field harvest: `potato_harvester_2row` required for root crops, stone/bruise dockage graded, integer
  `cwt` lot, cure outcome grade, storability and 1-12%/30-day loss persisted.
- Root storage: `store_root_crop` requires a root unit and quality record; Night decay prices cellar
  temperature/RH, clamp condition, ventilation and rot; grain-bin shrink/heating correctly skip root lots.
- Contract gate: strict no-contract refusal with `sign_forward_contract`, 0.8 fallback priced at harvest.
- Plow obligation set at harvest, held at plant, cleared only by till.

## Findings (see findings-and-fixes.md)

POT-01 High; POT-02, POT-03, POT-04, POT-05, POT-06 Medium; POT-07, POT-08, POT-09, POT-10 Low.

## Not verified / open risks

- No runtime probe, so reachability/execution/settlement are source-traced only.
- No fixed-seed 365-day run; profitability, second-season durability and terminal state are not demonstrated.
  The zoned-lift unit defect (POT-01) is the main technical blocker to the cellar loop.
- Crop profitability is not inferred from the scripted reference or one seed; technical support and
  economic viability are reported separately.
