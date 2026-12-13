# Findings and fixes

All findings are **source-verified** against current
`/workspace/farmer-bench/src/farmbench` (2026-12-13). No runtime probe was
authorized.

## CW-01 (Medium) - a lost calf still banks a colostrum newborn

- **Evidence.** The loss branch calls `recordHerdBirth` with
  `COLOSTRUM_LITRES_PER_CALF` and no surviving calf
  (`registry-livestock-husbandry.ts:869-887`); `recordHerdBirth` adds
  `litres / COLOSTRUM_LITRES_PER_CALF` newborns and reserve
  (`livestock-nutrition.ts:410-431`); `giveColostrum` reads newborns
  (`livestock-nutrition.ts:434-500`).
- **Fix.** Skip `recordHerdBirth`'s reserve/newborn on loss (or pass 0 litres
  and the real surviving count) in `assistBirthLivestock`.
- **Positive regression.** A jack loss leaves newborns and reserve unchanged.
- **Negative regression.** A successful assisted birth still banks one newborn.

## CW-02 (Medium) - caller declares the nitrogen tank level for AI service

- **Evidence.** `nitrogenTankLevelPct` is read from input, bounded 0..100 and
  persisted (`registry-livestock-husbandry.ts:401-414`); conception reads it
  (`registry-livestock-husbandry.ts:435-440`).
- **Fix.** Derive tank state from persisted inventory/refills; refuse a caller
  value.
- **Positive regression.** Omitting the level uses the persisted tank.
- **Negative regression.** A low persisted tank lowers conception.

## CW-03 (Medium) - same-phase retries reuse the seeded draw

- **Evidence.** `rngPhaseCoordinate(yearIndex, phase, 'ai_conception'|'natural_conception', herd.id)`
  (`registry-livestock-husbandry.ts:472-484, 532-544`).
- **Fix.** Include an attempt counter or the tick in the coordinate.
- **Positive regression.** A second AI attempt in the same phase can succeed.
- **Negative regression.** Two different herds keep independent draws.

## CW-04 (Medium) - gestation loss is silent

- **Evidence.** The loss branch reopens the dam with no notice
  (`livestock-breeding.ts:317-327`), and the Night caller emits none
  (`livestock-tick.ts:787-800`).
- **Fix.** Emit one deduplicated `PREGNANCY_LOST` notice with herd id and the
  contributing reasons.
- **Positive regression.** A loss produces one alert naming the herd.
- **Negative regression.** A normal calving produces none.

## CW-05 (Medium) - mortalityCheck is a dead compatibility shim (prior C-01)

- **Evidence.** `livestock.ts:181-190` has no caller; the live path is
  `dailyMortality` at `livestock-tick-helpers.ts:424`.
- **Fix.** Delete or mark `@deprecated` and document `dailyMortality` as the
  authority.
- **Positive regression.** No dead export remains.
- **Negative regression.** Live mortality is unchanged.

## CW-06 (Low) - forecast parturition item is never retired

- **Evidence.** `forecastOnly` scheduled item (`registry-livestock-husbandry.ts:559-573`)
  has no settlement consumer (only read at `observe-views.ts:3648`).
- **Fix.** Remove or expire it when the calving/loss is stamped.

## CW-07 (Low) - breeding technician is stored but unvalidated

- **Evidence.** `technicianId` persisted (`registry-livestock-husbandry.ts:399-414, 595-607`);
  no roster check or labour charge.
- **Fix.** Validate against the crew and record operator hours.

## CW-08 (High) - unassisted calving ignores dystocia risk

- **Evidence.** `advanceHerdGestation` never calls `dystociaRisk`
  (`livestock-breeding.ts:295-343`), while `assistBirthLivestock` does
  (`registry-livestock-husbandry.ts:801-857`).
- **Fix.** Apply a seeded dystocia outcome in the unassisted Night path using
  the same persisted sire/dam inputs.
- **Positive regression.** A severe-risk unassisted birth can lose the calf.
- **Negative regression.** A routine birth is unchanged.

## CW-09 (Medium) - no assist-window alert

- **Evidence.** Only `calvingDue.dueDay` is published
  (`observe-views.ts:3640-3655`).
- **Fix.** Publish an assist-window deadline with `manage_livestock` as the
  enabling tool.
- **Positive regression.** The deadline appears seven days before due.
- **Negative regression.** Other herds' alerts are unaffected.

## CW-10 (Medium, economic) - reproductive edge confounded

- **Evidence.** CW-01, CW-03, CW-08; no run.
- **Impact.** Profitability is not established.

## Re-audit guard status

- **C-01:** still present (CW-05) as a dead shim; the live loop is healthy.
- **C-02:** partially closed - `calvingDue.dueDay` is published with
  `forecastOnly` (`observe-views.ts:3640-3655`); no assist-window deadline
  (CW-09).
- **C-04:** not independently re-derivable from source notes; no scratch-file
  claim is made here.
