# Stage 3 - Flight gating

## What works (source-verified)

- `apiary-quality.ts#forageIndex` is a bounded 0..1 product of temperature score (0.2 outside 12-35 C, 1 in the 18-32 C optimum, 0.65 otherwise), wind score (full to 4 m/s, then -0.12/m/s to a 0.2 floor), rain score (1 dry, falling to 0 at 5 mm), frost penalty (0.7 below 2 C), bloom factor (1 bloom / 0.3 dearth), smoke and drought factors. Driving rain above 5 mm while blooming grounds foragers outright (returns 0).
- The bands are ordered and calibrated constants with documented owners, and `forageIndex` validates all numeric inputs.
- It is consumed in colony nectar flow (`bees.ts` line 1293) and by the pollination path.

## Gaps for an agent

- The bands are tuned for *bloom* foraging and applied to all colonies; a non-blooming field already drops to the dearth floor, but there is no separate flight threshold for honeydew/wildflower foraging (Low).
- Wind enters both `forageIndex` and `forageWeatherFactor` with different curves (two weather models for one effect) (Medium).

## Verdict

**Functional**: flyable and non-flyable days are distinguished for real.
