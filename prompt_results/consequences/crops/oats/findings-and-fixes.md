# Findings and fixes — `oats`

## Resolved since prior audit

No prior audit artifacts were available; nothing is claimed resolved. Runtime not re-probed.

---

## O-01 — Unharvested-oats carryover is never priced (High)

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (`:669-685`, no caller),
  `UNHARVESTED_HISTORY_MARKERS` (`:694-698`), `unharvestedCarryoverFitnessFactor` (`:750-782`).
- **Why it matters:** abandoning an oats stand leaves no marker and no next-year fitness haircut.
- **Exact fix:** write a yield-less history row at planting and add oats (or a generic marker).
- **Positive regression:** abandon oats, cross boundary, replant → fitness ≤ 0.94.
- **Negative regression:** harvested oats → no haircut.

## O-02 — Fractional seed rate on odd acres is rejected (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-planting.ts:882-905` (requires a safe-integer `seedUnits`),
  `effectivePlantingSeedRate` (`crop-completion.ts:718-734`), `oats.json` (2.5 bu/ac).
- **Why it matters:** 2.5 bu/ac × an odd acreage is x.5 bushels; omitting `seedUnits` makes the default path throw `VALIDATION_ERROR` even though the rate is valid.
- **Exact fix:** round seed units up at the tool boundary (and record the rounding), or accept a fractional seed quantity for bu-based rates.
- **Positive regression:** plant 3 acres of oats with no `seedUnits` → accepted, 8 bu debited.
- **Negative regression:** 10 acres → 25 bu debited.

## O-03 — Oats has no harvest-window gate (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-harvest.ts:326-370`.
- **Why it matters:** the Jul 5–25 window is advisory, so a mature stand can be combined in a later year.
- **Exact fix:** apply the dated-window gate to all `date_range` crops.
- **Positive regression:** harvest after Jul 25 → `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest Jul 10 → accepted.

## O-04 — Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:369-374`, `:433-450`; `crop-completion.ts:826-831`.
- **Why it matters:** the calibrated spring-grain curve prices only late tiers; the declared early slope (`timing-curves.ts:67-72`) is unused. Oats can be planted from Mar 20 with no early penalty beyond soil temperature.
- **Exact fix:** add an early tier and apply it.
- **Positive regression:** plant Mar 20 on warm soil → factor < 1.
- **Negative regression:** plant Apr 1–15 → factor 1.

## O-05 — Final planting day (Apr 30) is later than the catalog window (Apr 25) (Low)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:956-971` (`oats: 120`), `oats.json` planting window end Apr 25.
- **Why it matters:** Apr 26–30 planting is outside the catalog window but still insured.
- **Exact fix:** align the dates or document the difference.
- **Positive regression:** Apr 27 planting reports the warning and covered status with an explanation.
- **Negative regression:** Apr 10 planting unchanged.

## O-06 — Oats shares the spring-grain calibrated optimum (Low)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:369-374`, `:424`.
- **Why it matters:** the calibrated optimum is Apr 1–25 for oats and barley, while the oats catalog optimum is Apr 1–15; the late penalty begins at day 122 (May 2), after oats' own final planting day 120.
- **Exact fix:** give oats its own calibrated window keyed to its catalog optimum.
- **Positive regression:** Apr 20 planting for oats is penalized but for barley is not (or both are consistent).
- **Negative regression:** Apr 10 planting unchanged.

## O-07 — Test-weight and moisture risk are only advisory until a lot exists (Low)

- **Evidence class:** source-verified.
- **Symbols:** `drying.ts:905-909`, `grain-handling.json:71-92`.
- **Why it matters:** the 32 lb/bu basis is correct, but low test weight only affects the mycotoxin coefficient; there is no pre-harvest grade warning.
- **Exact fix:** surface projected test weight in field status.
- **Positive regression:** status shows a low-test-weight outlook for stressed oats.
- **Negative regression:** healthy oats show the catalog band.
