# Stage 7 — Profit

Does a fixed-seed 365-day year reward early response and punish ignored warnings, or are the indices cosmetic no-ops?

## What works

- **Warnings are not cosmetic.** Cold danger on the Night tick adds a real (if small) health and mortality penalty, and shelter measurably reduces it through `shelterThermalRelief`. Over a year with several cold snaps, responding vs not produces different head/health trajectories on the same seed.
- **Heat has a real breeding consequence.** `thiConceptionPenalty` in `livestock-breeding.ts` reduces conception under high THI, so ignoring heat costs reproductive output even though it is not a mortality path.
- **Determinism:** all thermal inputs derive from seeded daily weather, so the comparison across strategies is fair.

## What is broken or missing for an AI agent

- **The heat mortality signal is not THI-driven**, so an agent that responds only to `heatDanger` can miss heat losses that the raw-temperature band path imposes (or over-respond on a humid day that is dangerous on THI but not on the mortality path).
- **The cold penalty is capped small**, so the profit difference from sheltering is modest and may be dominated by the shelter's capital cost; the early-warning edge is real but weak.
- **No attributed thermal loss** in observation means the agent cannot learn the value of responding within a run.

## Conclusion

The index loop is live, delivered and consequential, but the strongest consequence is breeding (heat) and a bounded cold penalty, not dramatic losses. Recommended check: `--seed 1`, 365 days, compare (a) no shelter/no response, (b) respond on `coldDanger`/`heatDanger` with barn + water, (c) permanently barn-housed; measure head lost, health, conceptions and NAV net of shelter cost.

## Key references

- `lat.md/livestock-systems.md`, `lat.md/finance.md`
- `src/farmbench/engine/livestock-tick.ts` (thermal mitigation)
- `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`
