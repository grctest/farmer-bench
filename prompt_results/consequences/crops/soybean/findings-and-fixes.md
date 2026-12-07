# Findings and fixes — `soybean`

## Resolved since prior audit

No prior audit artifacts were available; nothing is claimed resolved. Runtime not re-probed.

---

## S-01 — Unharvested-soybean carryover is never priced (High)

- **Evidence class:** source-verified.
- **Symbols:** `field-history.ts#withPlantingHistoryQuality` (`:669-685`, no caller),
  `field-history.ts#UNHARVESTED_HISTORY_MARKERS` (`:694-698`), `unharvestedCarryoverFitnessFactor`
  (`:750-782`), `crop-completion.ts:821-833`.
- **Why it matters:** an unharvested soybean year leaves no marker and no fitness haircut, contradicting the "rotation partner failure is consequential" requirement.
- **Exact fix:** write a yield-less history row at planting and add soybean to the marker set (or make it generic).
- **Positive regression:** plant, skip harvest, cross boundary, plant corn → fitness < 1 with a named marker.
- **Negative regression:** harvested soybean → no unharvested haircut.

## S-02 — Soybean has no harvest-window gate (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `registry-work-order-harvest.ts:326-370`.
- **Why it matters:** the Sep 25–Nov 15 window is advisory only; a mature stand can be combined in a later year.
- **Exact fix:** apply the dated-window gate to all `date_range` crops.
- **Positive regression:** harvest after Nov 15 → `OUTSIDE_HARVEST_WINDOW`.
- **Negative regression:** harvest Oct 1 → accepted.

## S-03 — Early planting before the optimum is unpriced (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `timing-curves.ts:433-450`; `crop-completion.ts:826-831`.
- **Why it matters:** only late tiers are charged; the declared early slope (`timing-curves.ts:51-58`) is never applied for calibrated crops.
- **Exact fix:** add and apply an early tier.
- **Positive regression:** plant before May 20 on warm soil → factor < 1.
- **Negative regression:** plant May 20–Jun 5 → factor 1.

## S-04 — Rotation-partner credit is not a ledger entry (Low)

- **Evidence class:** source-verified.
- **Symbols:** `crop-completion-harvest.ts:625-641`.
- **Why it matters:** gate wording refers to "N-credit entries" posting once; in fact the credit is a soil-pool mutation with no ledger line, so it is invisible in cash/NAV except through later yield.
- **Exact fix:** document it as a soil credit, or expose it in the harvest settlement summary.
- **Positive regression:** harvest soybean → soil nitrate+ammonium rises by 40 lb/ac × 1.12085 kg/ha.
- **Negative regression:** consecutive soybean → no second rise.

## S-05 — Skipping harvest avoids rotation/continuous pressure (Medium)

- **Evidence class:** source-verified.
- **Symbols:** `yield.ts:46-86`; `field-history.ts:23-35`.
- **Why it matters:** history rows come only from harvest, so abandoning a year resets consecutive-crop and legume-predecessor signals.
- **Exact fix:** record planting rows (S-01).
- **Positive regression:** soybean-corn with an abandoned soybean year still counts the soybean predecessor for quality.
- **Negative regression:** a clean rotation is unchanged.

## S-06 — Pollination seam breadth unproven (Low)

- **Evidence class:** source-verified (mapping), partial (effect).
- **Symbols:** `bees.ts:630`, `:655-705`.
- **Why it matters:** soybean `pollination_effect: light` maps to a 0.25 sensitivity, but the full effect of hive availability on realized yield was not traced end to end.
- **Exact fix:** none required if the mapping is intended; add a targeted test.
- **Positive regression:** hives present at flowering raise `pollinationFactor` above 1.
- **Negative regression:** no hives → factor 1 (never below).
