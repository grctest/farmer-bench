# 110 — Paid-information-portfolio farmer (audit)

- Persona/horizon: seed `110` (proposed-regression seed only), single baseline ruleset, standard catalog opening, 365-day primary horizon (strip-trial 3-year decision analysed across years where the code requires it). Runtime **not re-probed** (operator HARD constraint); claims **source-verified** or source-derived arithmetic. No tests/lint/checks run; nothing outside `prompt_results/` modified.
- Lat read: `README.md`, `CHANGELOG.md`, direct `lat.md/*.md` focus files (`information-programs.md`, `precision-agronomy.md`, `events-markets.md`, `marketing-channels.md`, `scoring.md`, `tool-catalog.md`); prompt-named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` absent under `lat.md/` (glob-verified).

## Verdict (separate)

- **Technical: PARTIAL.** Purchase→fidelity→scouting/advice chain is live, and price-topic advice now reaches `sell_spot`/HTA settlement within a 100 bps cap (so prompt F110-01 is narrowed, not simply re-confirmed). Strip-trial variety decisions are written to state but consumed by no planting handler, and can only fire on 3-year trials; forecasts are scored read-only.
- **Economic: WEAK/NEGATIVE by default.** Portfolio costs are real cash (sensors 12,000–65,000¢; subscriptions 18,000–60,000¢/yr) while the only automatic priced payoff is ≤1% of a spot sale per fresh signal. Source-derived break-even needs multi-million-cent sales per signal unless the agent manually converts reads into timing/variety choices (which the system does not bind).

## Index

- `stage-1-portfolio-purchase.md`, `stage-2-fidelity.md`, `stage-3-forecast-skill.md`, `stage-4-trial-inference.md`, `stage-5-settlement.md`
- `findings-and-fixes.md` (F110-01 narrowed + F110-02…), `verification.md`
