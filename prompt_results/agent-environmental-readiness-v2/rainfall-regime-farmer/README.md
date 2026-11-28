# Rainfall-regime farmer — audit index (re-run against current source)

This is a **re-audit**. Every previously reported gap was re-checked against the current `src/`; items that no longer reproduce are marked **resolved** in `findings-and-fixes.md`, not silently carried forward. Evidence labels: **source-verified** (current source read), **runtime-probed** (executed against current engine), **committed-artifact** (published reference artifact).

**Lens:** calibrated precipitation structure — Ames anchor, wet/dry Markov spells and Gamma rain bands — as a whole-season edge. **Persona:** fixed-seed (seed 1) 365-day tool-call season; no live model provider; no fertilizer rate or price setting. **Verdict:** the calibration is live and the realized-vs-anchor read was repaired; regime conditioning of the spell chain, the forecast regime fields and a dedicated regime read tool remain incomplete.

## Stage map

1. [Orientation](stage-1-orientation.md) — climate/field/forecast baseline.
2. [Regime and forecast read](stage-2-regime-and-forecast-read.md) — wet/dry state, bands, confidence.
3. [Realized rain versus anchor](stage-3-realized-rain-versus-anchor.md) — season-to-date gap detectability.
4. [Spell sequencing](stage-4-spell-sequencing.md) — coherent wet/dry runs and whiplash.
5. [Fieldwork and stress effects](stage-5-fieldwork-and-stress-effects.md) — trafficability and crop water stress.
6. [Seasonal outcome](stage-6-seasonal-outcome.md) — settlement from realized water.
7. [Profit](stage-7-profit.md) — fixed-seed consequence and counterfactual evidence.

[Findings and fixes](findings-and-fixes.md) — severity-ranked current findings, resolved prior findings, verified-working mechanics.
