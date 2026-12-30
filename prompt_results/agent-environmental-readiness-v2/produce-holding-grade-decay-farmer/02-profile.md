# 2 — Profile

## Question

**Does `produceHoldingProfileForCrop` select the right decay curve from the catalog rather than a caller label?**

## Sources

- `lat.md/crops.md#Crop quality and rotation memory`
- `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` (line 754)
- `src/farmbench/engine/crop-quality.ts#produceHoldingDays` (line 770)
- `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (line 835)
- `src/farmbench/catalog/data/grain-handling.json` (`handling_class: "produce"`)

## What works

- `produceHoldingProfileForCrop(cropId)` resolves `grainHandlingCatalog.profiles` on **`candidate.crop_id === cropId && candidate.handling_class === 'produce'`** — a catalog lookup, not a caller label (`source-verified`).
- Catalog produce inventory is exactly one profile (`probes/probe-profile.seed1.out`):

  | crop | short_term_holding_hours | safe temp °C | safe RH % | ideal harvest moisture % |
  |---|---|---|---|---|
  | `pumpkin` | 168–336 | 10–13 | 70–75 | 80–85 |

- Resolution is positive only for `pumpkin`; `produceHoldingProfileForCrop('corn')` and `produceHoldingProfileForCrop('not_a_crop')` are `undefined`. `produceHoldingDays('pumpkin') = 14` (round(336/24)).
- Caller labels cannot select a curve or raise a grade: `hold_produce` ignores `grade: 'A'` and `priceCentsPerLb: 99` and still returns the catalog-derived `projectedGrade: null` and `holdingTempC: 11.5`; a non-produce `corn` lot is refused with `NON_PRODUCE_CROP` (`probes/probe-profile.seed1.out`).
- The loss curve is fully state-derived (`probes/probe-profile.seed1.out`):
  - in-band (11.5 C / 72.5 %): `hours/336 × 0.22`, 0 → 0.22 at 336 h, grade `null` until 0.2 then `rotted`;
  - warm (20 C / 80 %): 0.146 at 24 h, 0.291 at 48 h (grade `rotted`);
  - cold (4 C / 72.5 %): `chilled` + `chillingPct` up to 24 (pumpkin-only, gate `PUMPKIN_CHILLING_INJURY_MAX_C = 10`).

## What is broken or missing for an AI agent

1. **Only `pumpkin` has a produce profile.** Every other vegetable/fruit the lens implies (tomato, apple, leafy greens) is absent from `grain-handling.json` and from `catalog/data/crops/`, so the prompt's "perishable vegetable and fruit lots" narrows to a single crop in this build. An agent gets no path for any other produce lot. (`runtime-probed` via the crop enumeration in `probes/probe-profile.seed1.out`.)
2. **Curve is a flat window fraction.** `base = min(1, hours/windowHours) × 0.22` is independent of the crop's storability/quality; the only condition terms come from the optional recorded temperature/RH. There is no quality-at-harvest input to the produce decay curve (unlike grain storability), so a high-quality and a poor-quality pumpkin decay identically.
3. **No produce profile for `potato`-style produce** is correct (potato is `root`), but the `produce` handling class is not documented in `lat.md/crops.md#Crop quality and rotation memory` — the docs cite `produceHoldingLoss` only in `lat.md/crop-operations.md`. An agent reading the crops doc cannot discover the produce path.

## Exact fixes

- Add the missing fruit/vegetable crops (or document the single-crop scope) in `src/farmbench/catalog/data/crops/` and add matching `produce` profiles in `src/farmbench/catalog/data/grain-handling.json`; no engine change is needed because `produceHoldingProfileForCrop` and `harvestQualityOverlay` read the catalog generically.
- If produce quality is meant to scale decay, thread `stand.cumulativeQuality` into `harvestQualityOverlay`'s produce branch and store a produce `storability` (currently hard-coded `1` at `crop-quality.ts:1198`) so `produceHoldingLoss` can weight `base` by it.
- Add a `produce` handling-class paragraph to `lat.md/crops.md#Crop quality and rotation memory` naming `produceHoldingProfileForCrop`, `produceHoldingDays`, `produceHoldingWindowStatus`, `produceHoldingLoss`.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **PASS** for catalog selection and caller-label rejection; scope limited to `pumpkin`.
