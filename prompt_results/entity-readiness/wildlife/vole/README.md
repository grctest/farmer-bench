# Vole (`vole`) - entity readiness audit

- Prompt: `prompts/plan-prompt/wildlife-04-vole.md`
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Profile (source-verified): peak day 30, spread 120, vulnerable days 0-365, 0.05 damage/animal-day, hosts alfalfa/corn/soybean.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** seeded year-round pressure, threshold, capped damage, `rodent_control` (1,400c/ac, 0.62, 60 d, habituation 0.002/day) and bounded observations are live. Stale-sighting hidden-pressure readout remains (Medium).
- **Economic viability:** not established.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-profile.md` | pass |
| 2 | `stage-02-seeded-pressure.md` | pass |
| 3 | `stage-03-threshold-floor.md` | pass |
| 4 | `stage-04-live-damage.md` | partial |
| 5 | `stage-05-control-install.md` | partial |
| 6 | `stage-06-observation-alerts.md` | partial |
| 7 | `stage-07-failure-modes.md` | partial |
| 8 | `stage-08-profit-invariants.md` | not verifiable |
