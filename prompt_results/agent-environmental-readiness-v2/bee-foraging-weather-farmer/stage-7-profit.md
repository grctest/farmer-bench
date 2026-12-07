# Stage 7 — Profit

Does a fixed-seed 365-day year reward placing hives and timing harvest to flyable weather and punish ignoring rain and wind, or is weather purely cosmetic?

## What works

- **Weather changes realised honey and pollination income.** Honey gain is multiplied by `forageIndex` (stage 4) and pollination settlement by a 0.4–1.0 forage scale (stage 5), so the same seed produces different revenue for different placement/harvest timing.
- **Placement and siting change the multiplier,** so where hives go matters.
- **Feeding has a cost/benefit:** when weather blocks flow the agent can feed the colony (`manage_bees feed`), trading cash for colony survival through a dearth.
- **Determinism:** all weather is seeded, so the comparison across strategies is fair.

## What is broken or missing for an AI agent

- **The signal is a gradient, not a cliff,** and the temperature floor of 0.2 plus the pollination floor of 0.4 mean bad weather never fully zeroes income; the profit difference between good and bad timing is real but muted.
- **Grade is weather-insensitive** (stage 6), so the premium for good weather is limited to quantity, not quality.
- **No attributed weather loss** in observation makes it hard for the agent to learn the value of timing within a run.

## Conclusion

Weather-gated foraging is live and the profit gradient points the right way (better siting + harvesting on flyable days + feeding through dearth beats ignoring weather). Recommended check: `--seed 1`, 365 days, compare (a) hives placed and harvest on calendar dates, (b) hives placed for high siting and harvest only when `forageIndex` is high, (c) (b) plus feeding during dearth, measuring honey pounds, grade mix, pollination fees and NAV.

## Key references

- `lat.md/livestock.md#Apiary`, `lat.md/finance.md`
- `src/farmbench/engine/bees.ts#updateColony`, contract settlement
- `src/farmbench/engine/apiary-quality.ts#forageIndex`, `#honeyGrade`
