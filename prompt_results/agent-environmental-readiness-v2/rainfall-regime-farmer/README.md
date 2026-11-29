# Rainfall-regime farmer — audit index (re-run)

Audit of calibrated precipitation structure (Ames anchor, wet/dry Markov spells, Gamma bands) through the public tool surface over a 365-day season, against current `src/` and non-test `lat.md` docs plus root `README.md`.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Climate and water baseline | Works |
| [stage-2-regime-and-forecast-read.md](stage-2-regime-and-forecast-read.md) | Regime and forecast read | Partial |
| [stage-3-realized-rain-versus-anchor.md](stage-3-realized-rain-versus-anchor.md) | Realized rain versus anchor | Works in observation; no tool |
| [stage-4-spell-sequencing.md](stage-4-spell-sequencing.md) | Spell sequencing | Broken under regime |
| [stage-5-fieldwork-and-stress-effects.md](stage-5-fieldwork-and-stress-effects.md) | Fieldwork and stress effects | Works |
| [stage-6-seasonal-outcome.md](stage-6-seasonal-outcome.md) | Seasonal outcome | Works |
| [stage-7-profit.md](stage-7-profit.md) | Profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 5 current findings |

**Overall verdict:** PARTIAL — the calibrated generator is live and the anchor gap is now visible in observations, but the wet/dry chain ignores regime, the forecast omits band/streak fields, and the published counterfactual is a soil proxy. Two former findings are fixed. Evidence: [S] source-verified, [R] runtime-probed, [A] committed-artifact. No provider invoked; nothing outside this folder written.
