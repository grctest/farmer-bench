# Stage 5 — Varroa carryover (winter-colony-survival)

**Intent.** Does mite pressure entering winter compound overwinter losses?

**Source-verified chain.** `apiary-quality.ts#varroaSeasonFactor:88` (peak day 190, spread 70, winter floor 0.08, optional thermal factor) multiplies catalog `daily_mite_growth=0.001` by `MITE_SEASONAL_GAIN=26` in `bees.ts:1114-1118` (`/4` per tick), so peak-season growth ≈0.026/day vs winter ≈0.002/day. `updateColony` (`bees.ts:325-353`) applies a health debit once `miteLevel > MITE_HEALTH_DEBIT_THRESHOLD=0.5` (`bees-mite-constants.ts:4`). The spring checkpoint at day 365 reads the persisted `entry.colony.miteLevel` and passes it to `winterLossFraction` (`bees.ts:1382-1392`), where `miteShare` adds up to 0.25 to the loss probability.

**Runtime probe:** `varroaSeasonFactor(190)=1`, `(15)=0.082`; `winterLossFraction` with mite 0.6 vs 0.05 differs by ≈0.14.

**Verdict:** seasonal mites are live, damage health, and raise winter loss — carryover is real. The agent can suppress it with `manage_bees action:treat` (56-day withdrawal required); no dead end.
