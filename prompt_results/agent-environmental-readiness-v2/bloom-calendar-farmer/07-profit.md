# Profit

## Scope

does a fixed-seed 365-day year reward aligning hives to bloom windows and punish mowing blooming nectar, or is the calendar inert?

## What works

- The calendar is not inert: aligning the hive to a bloom crop and `near_bloom` placement roughly doubles the year's honey and nearly doubles colony health in the fixed-seed run. `evidence: runtime-probed` (P6, seed `bloom-probe-6`, apiary-only, no contracts):
  - seamless wildflower only: peak 10.63 kg, end health 70.4, stored grade B;
  - seamed flowering canola + `near_bloom`: peak 16.67 kg, end health 92.6, stored grade A;
  - same, cut at day 100: peak 12.06 kg, end health 75.6, stored grade A;
  - seamed vegetative (no bloom): peak 2.92 kg, end health 42.0, stored grade B.
- Mowing a blooming field costs real honey and health: 16.67 → 12.06 kg (−28%) and 92.6 → 75.6 health in the season sim; the one-day drop is 4.2× (P2). `evidence: runtime-probed`.
- Honey sales are real: `sell_product` prices `honey_extracted` at 500 cents/lb (catalog) and the harvest lot carries the grade multiplier; hive purchase is 25,000 cents (`apiary.json`). `evidence: doc-verified, runtime-probed` (P5: 44 lb → 22,000 c).
- Pollination contracts add a second revenue leg (calibrated fee ~7,750 cents/hive, `CALIBRATED_APIARY`), and contract settlement reads the same `bloomOverlapDays`/`standFloweringDays` flow (`src/farmbench/engine/bees.ts#createApiarySystem`). `evidence: source-verified`.

## What is broken or missing

1. **[Medium] Honey-only margin is thin at the shipped calibration.** Best fixed-seed bloom run peaked at 16.67 kg ≈ 36.7 lb ≈ 18,370 cents at the 500 c/lb catalog price, below the 25,000 c hive cost; the calibrated surplus band in `CALIBRATED_APIARY` is 55–75 lb/hive/yr (25–34 kg). With `daily_nectar_flow_kg = 0.08` and 181 nectar days the theoretical no-weather maximum is ≈ 41.6 kg at population/health 2×; weather averaging roughly halves it. To hit the published band at this seed the daily flow needs to be ~0.12–0.15 kg, or the band needs to be re-stated. `evidence: runtime-probed` (P6), `source-verified` (`apiary.json`, `calibrated-livestock.ts#CALIBRATED_APIARY`).
2. **[Low] No season-end warning.** Because winter consumes up to 60 lb/hive of stored honey, a hive left unharvested at day 240 ends the year at zero honey (P6 `yearEndHoney: 0` for all four runs) and the agent is not alerted to harvest before the nectar season closes. `evidence: runtime-probed` (P6).
3. **[Low] The one-day blackout penalty is invisible if the agent only reads `get_observation`**: the apiary `inBloom` stays calendar-only and `forage_report` ignores the cut (see `04-mowing-blackout.md`, `05-honey-flow.md`), so the agent may not notice a mow it made cost it 28% of the season. `evidence: runtime-probed` (P3, P11).
4. **[Low] The `apiary:bloom` alert cannot be acted on directly**; it has no enabling tool and no next-window date, so a profit-focused agent gets a warning with no plan. `evidence: runtime-probed` (P9).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`.
- Outcome: **The calendar is live and rewards bloom alignment while punishing mowing; honey-only profitability at the shipped calibration is marginal**; fix F7 covers the calibration gap.
