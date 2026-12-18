# Stage 3 — Intervention

**Question.** Does a timely spray or resistant variety change the *persisted pressure* rather than
only a notice?

## What works (source-verified)

- A protectant is a real, paid work order: `spray_field` / `createSprayWorkOrder` records the
  field's current stage and completion ordinal; the spray book uses machine, operator and cash
  cost. Completed sprays are collected at harvest by `completedHarvestSprays`
  (`crop-completion-harvest.ts:1100-1105`).
- `src/farmbench/engine/crop-completion.ts#potatoBlightProtectantWindow` (`:1330-1372`) filters
  completed fungicides and, when a flowering ordinal and pressure ≥ 0.3 exist, records
  `pressureWindowStartDay = flowering − 10`, `pressureWindowEndDay = flowering + 14` and the last
  in-window spray day. This is the crop-specific 10-before/14-after protectant window published in
  `pests.ts#CROP_SPRAY_WINDOWS.potato` (`:1375-1382`).
- `src/farmbench/engine/crop-quality.ts#potatoBlightTimingAdjustment` (`:2038-2072`) is called at
  harvest (`crop-completion-harvest.ts:1178-1188`). In-window: value factor
  `clamp(1 − pressure*0.1, 0.9, 1)`, grade US No. 1 (or US No. 2 if pressure > 0.6). Outside:
  pressure ≥ 0.55 → 0.6 / `sample`; ≥ 0.3 → 0.85 / `US No. 2`. The value factor multiplies into
  `settledValueFactor` (`crop-completion-harvest.ts:1367-1372`), so a missed window changes the
  paid price, not just a notice.
- The general disease channel *is* spray-responsive: `fieldPestQuality` in
  `agronomy.ts:1691-1755` applies `recentTargetedSpray` (from
  `pests.ts#sprayControlRecently`) to the `potato_late_blight` profile's fungicide efficacy, so a
  completed fungicide reduces that channel's pressure contribution to daily quality. This is a
  real state interaction, not a notice.

## Gaps (source-verified) — the central seam

- **The persisted blight pressure never changes with a spray.** `agronomy.ts:1541-1552` recomputes
  `potatoBlightPressure` nightly from weather + stage + `priorPotatoSeasons` only; there is no
  fungicide-cover, resistance or sanitation input. `field.cropQuality.blightPressure` therefore
  stays identical before and after a perfect protectant program, and
  `potatoBlightQuality(blightPressure)` (`agronomy.ts:1756-1758`) applies the same 0.4–1.0 drag to
  the stand's cumulative quality either way. The spray benefit exists only at harvest through
  `potatoBlightTimingAdjustment` and in the *separate* general disease channel — the persona's
  "pressure reduced by intervention" expectation is not met on the persisted blight channel.
  This confirms the prompt's `[Medium-High] spray/variety never changes persisted blight pressure`.
- **No blight-resistant-variety lever.** `varieties.json` publishes `disease_resistance_pct`
  (e.g. `potato_russet_standard` = 50) and `crop-completion.ts#resolveVarietyTraits` reads it, but
  it is only used to rescale generic stress-slot weights in `applyPlantCompletion`
  (`crop-completion.ts:1073-1087`, `pestWeight = 1 - 0.3 * diseaseResistance`). It never reaches
  `potatoBlightPressure`, `potatoBlightQuality`, `potatoBlightTimingAdjustment` or
  `potatoCureOutcome`. Searching `varieties.ts`, `crop-quality.ts` and `pests.ts` finds no
  blight-specific variety term. A "resistant variety" strategy is therefore not representable.
- **Legacy window is permissive.** `potatoBlightTimingAdjustment` uses
  `windowKnown ? inWindowCheck : input.sprayedProtectant` (`:2049-2058`), and
  `potatoBlightProtectantWindow` returns `sprayedProtectant: anyFungicide` with null window fields
  when flowering is unknown or pressure < 0.3 (`:1349-1358`). On such state a late, out-of-window
  spray earns the same protected grade/value as a timely one.

## Fix

- `src/farmbench/engine/crop-quality.ts#potatoBlightPressure`: add optional `fungicideCoverDays`
  (bounded days of protection from completed fungicide passes) and `varietyResistance` (0..1 from
  `resolveVarietyTraits(...).diseaseResistance`) and apply them as multipliers to the pressure
  before the final clamp, e.g. `pressure *= (1 - 0.6 * coverFactor) * (1 - 0.5 * varietyResistance)`.
- `src/farmbench/engine/agronomy.ts:1541-1553`: derive `fungicideCoverDays` from completed
  `spray_field` work orders whose `productMode` is fungicide (reuse `pests.ts#sprayControlRecently`
  / `sprayEfficacyForField`) and pass `resolveVarietyTraits(field.cropStand.varietyId, 'potato').diseaseResistance`.
  Persist the result via `fieldCropQuality` as today so all readers share one number.
- `src/farmbench/engine/crop-completion.ts#potatoBlightProtectantWindow`: on missing flowering or
  sub-threshold pressure, return `sprayedProtectant: false` with an explicit
  `windowUnavailableReason` rather than crediting any fungicide; require the recorded window for
  the in-window branch in `potatoBlightTimingAdjustment`.
- Once pressure is intervention-responsive, re-evaluate whether the separate timing adjustment
  should remain a *timing* bonus only (not a second pressure discount) to avoid double credit.

## Evidence

`crop-quality.ts#potatoBlightPressure :65-104`, `#potatoBlightTimingAdjustment :2038-2072` ·
`agronomy.ts:1541-1570, 1691-1758` · `crop-completion.ts#potatoBlightProtectantWindow :1330-1372`,
`#resolveVarietyTraits :416-457`, `:1073-1087` ·
`crop-completion-harvest.ts:1100-1119, 1178-1188, 1367-1372` ·
`pests.ts#CROP_SPRAY_WINDOWS.potato :1375-1382`, `#sprayControlRecently` (cited by agronomy) ·
`catalog/data/varieties/varieties.json:45-50` · `lat.md/precision-agronomy.md#Pest pressure`.
