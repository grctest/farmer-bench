# Rainfall-regime farmer — audit index (renewed 2026-11-30)

Audit of calibrated precipitation structure (Ames anchor, wet/dry Markov spells, Gamma bands) through the public tool surface over a 365-day season, against current `src/` and non-test `lat.md` docs plus root `README.md`. All findings re-verified against current source.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Climate and water baseline | Works |
| [stage-2-regime-and-forecast-read.md](stage-2-regime-and-forecast-read.md) | Regime and forecast read | Partial |
| [stage-3-realized-rain-versus-anchor.md](stage-3-realized-rain-versus-anchor.md) | Realized rain versus anchor | Works in observation; no tool |
| [stage-4-spell-sequencing.md](stage-4-spell-sequencing.md) | Spell sequencing | Works; regime now conditions the wet draw |
| [stage-5-fieldwork-and-stress-effects.md](stage-5-fieldwork-and-stress-effects.md) | Fieldwork and stress effects | Works |
| [stage-6-seasonal-outcome.md](stage-6-seasonal-outcome.md) | Seasonal outcome | Works |
| [stage-7-profit.md](stage-7-profit.md) | Profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 4 current findings |

**Overall verdict:** PARTIAL — the calibrated generator, anchor-gap observation and regime-conditioned spell chain are live. Remaining core gaps: no consolidated season-scale regime tool, forecast rows omit band/streak/regime fields, and the published counterfactual is a generic soil proxy with no profitable seed. Three former findings are resolved. Evidence: [S] source-verified, [A] committed-artifact. No provider or test suite was run; nothing outside this folder written.
