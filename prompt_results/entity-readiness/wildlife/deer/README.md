# Deer (`deer`) - entity readiness audit

- Prompt: `prompts/plan-prompt/wildlife-01-deer.md`
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.
- Profile (source-verified): peak day 210, spread 150, vulnerable days 0-365, 0.045 damage/animal-day, hosts corn/soybean/alfalfa/wheat.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** seeded seasonal pressure, threshold math, capped damage path, controls with habituation and bounded observations are all live at source. Stale-sighting status can still fall back to hidden pressure and publish an exact damage factor (Medium).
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
