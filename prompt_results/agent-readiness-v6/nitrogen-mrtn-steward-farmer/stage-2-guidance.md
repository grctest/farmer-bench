# Stage 2 - MRTN guidance

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. Evidence class: source-verified.

## Registration and schema

- `get_corn_mrtn_n_rate_band` is registered once at order 18 in
  `observeToolEntries` (`src/farmbench/tools/registry/observe.ts:686-902`),
  domain `observe`, action `get_nutrient_advice`, phase `*`.
- Exported schema: `schemaWithExtraArgs('get_corn_mrtn_n_rate_band', 'observe',
  {previousCropId, previous_crop, fieldId, field_id})`
  (`observe.ts:692-697`); `schemaWithExtraArgs` unions the generated fallback
  keys with the extras and closes the object (`registry/schema-extras.ts:20-55`).
  The generated table already carries the same four keys
  (`src/farmbench/tools/input-schema-fallbacks.json`, tool
  `get_corn_mrtn_n_rate_band`), so no handler action is missing from the schema.
- `get_soybean_nitrogen_guidance` is registered at order 65
  (`observe.ts:1566-1580`), phase `*`, no arguments.

## Band truth

`cornMRTNNitrogenBand` (`src/farmbench/engine/nutrient-recommendations.ts:144-175`)
returns the calibrated bands from `CORN_MRTN_BANDS`
(`nutrient-recommendations.ts:42-53`):

| Previous crop | Min | Max | MRTN |
|---|---|---|---|
| soybean | 135 | 160 | 148 |
| corn | 185 | 218 | 202 |
| alfalfa | 135 (soybean band) | 160 | 148 |

- Alfalfa has no separate published band; it reuses the corn-after-soybean band
  and nets the terminated-stand credit in the recommendation
  (`nutrient-recommendations.ts:156-162`).
- The soybean credit (30-50, midpoint 40) is embedded in the 148 MRTN and is
  reported but never subtracted twice:
  `embeddedSoybeanCreditLbNPerAcre` (`nutrient-recommendations.ts:647-652`).
- `CORN_MRTN_BANDS` is consumed only inside this module (grep: 3 hits, all
  `nutrient-recommendations.ts`).

## Credited rate shared with the builder

`authoritativeCreditedNRecommendation`
(`nutrient-recommendations.ts:462-482`) wraps `cornNitrogenRecommendation`
(`:581-733`) and is called from:

- the readout `get_corn_mrtn_n_rate_band`
  (`observe.ts:785-792`), and
- `createFertilizerWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1484-1489`).

The readout also publishes `rateLbNPerAcre: creditedRecommendation.rateLbNPerAcre`
(`observe.ts:840`) and the adjusted min/max (`observe.ts:796-803`), so the
builder's final credited rate is surfaced - the prior V29-04 complaint is
addressed in current source.

## What is merely reported versus subtracted

- Subtracted (when supplied): alfalfa/dry-bean legume credit, manure year-one N,
  organic-matter mineralization, nitrate soil-test credit
  (`nutrient-recommendations.ts:620-652`).
- Reported only: the embedded soybean credit
  (`:647-652`), and the band itself.
- Never supplied by any production caller: `coverCropId`,
  `coverTerminationDaysBeforePlanting`, `alfalfaStandQuality`, `fallPlan`,
  `rescue`, `priceCheck`, `pkLime` (grep: each appears only inside
  `nutrient-recommendations.ts`). The cereal-rye immobilization add-back and the
  cover-mix residue credit therefore cannot occur through the public surface,
  even though `lat.md/nutrient-herd-detail.md` describes them as live.

## Divergences

- **Readout vs builder nitrate credit** (N29-R4): the readout passes
  `field.cropStand !== undefined` and publishes the undecayed credit when no
  crop is growing, while the builder passes `false` and always decays with the
  test's 30-day half-life (`observe.ts:767` vs `registry-work-orders.ts:1452-1467`).
- **Previous-crop source** (N29-R9): the readout trusts the caller's
  `previousCropId` and rejects `corn_early` with `UNSUPPORTED`
  (`observe.ts:715-734`), while the builder derives the rotation from persisted
  history and maps `corn_early` to `corn` (`registry-work-orders.ts:1465-1473`).

## Stage verdict

**Partially functional.** The band and credited rate are exposed and shared,
but the credit inputs that the guidance documents promise (cover, rye, alfalfa
stand quality, fall plan) are unreachable, and the readout's nitrate credit
does not match the builder's.
