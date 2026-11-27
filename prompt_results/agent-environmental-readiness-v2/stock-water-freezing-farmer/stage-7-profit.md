# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward heater/reserve planning and punish frozen water through thirst and mortality?

## Source-verified consequentiality

- Heaters (3,500 cents) zero the frozen fraction across every consumer (`livestock-reserves.ts:104`, `grazing.ts:382,408`, `livestock-tick.ts:287`), preserving drinkable litres, condition and live head; ice-breaking (600 cents/check) is a cheaper but repeated mitigation.
- Unmitigated freezing water reduces `waterSufficiency`, which drives `conditionDrift` (−0.35 share) and `dailyMortality` (+0.035 share) (`livestock-reserves.ts:162-165,217-220`) — real NAV effects.
- Frozen paddocks can be refused (engine), protecting rotation decisions when the agent supplies the freeze input.

## Evidence limitation

- The persona counterfactual is `herdLens('stock-water-freezing-farmer', 'herd health + value', HEALTHY, WEAK, ['watered','frozen'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:848-854`), a declarative opening-state health patch evaluated by `computeNav` (`:120-136`) — not a winter in which heaters prevent thirst deaths.
- Root `README.md` reports the scripted driver unprofitable on seeds 1–3 and the benchmark partial.

## Runtime status

**Runtime-probed: none.** `bun` unavailable; no seed-1 run, dispatch or lens execution was performed. All claims are source-verified.

**Verdict:** mechanically consequential; end-to-end profit reward is **unproven**, and the default rotation path can silently bypass the freeze gate.
