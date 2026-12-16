# Crow (`crow`) - entity readiness audit

- Prompt: `prompts/plan-prompt/wildlife-03-crow.md`
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Profile (source-verified): peak day 200, spread 100, vulnerable days 40-260, 0.025 damage/animal-day, hosts corn/soybean/sunflower.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** seeded seasonal pressure, threshold, capped damage, `bird_netting` control and bounded observations are live at source. Stale-sighting hidden-pressure readout remains (Medium).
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
