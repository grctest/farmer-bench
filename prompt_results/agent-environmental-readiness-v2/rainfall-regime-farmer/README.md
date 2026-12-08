# Rainfall-regime farmer — agentic readiness audit

Lens: *calibrated precipitation structure (Ames anchor, wet/dry Markov spells, Gamma rain bands) shapes a whole season's water*, played through the public tool surface over one 365-day season.

Grounding docs: [[weather#Daily weather]], [[weather#Forecasts]], [[weather#Field weather]], [[crops#Crop development]], [[land-water#Drainage]], [[tool-domains]], [[tool-catalog]], [[design-decisions]].

## Verdict

**Partially ready.** The calibrated generator is genuinely live: `dailyWeather` consumes the Markov wet state, the Gamma amount band and the Ames-normalized scale, and `get_climate` publishes regime, streak, `pWetTomorrow`, daily/season anchor gaps and solar gap. What is weak is the *forecast* surface (it drops band/streak detail) and the *profit* lens (it swaps soil nutrients, not rainfall). The wet-day threshold in the anchor is also not the threshold the generator uses.

Enhancement pass: original verdict `Partially ready` -> enhanced verdict
`Partially ready` (unchanged). Counts after re-verification: confirmed 5,
corrected 1, invalidated 0, new 1.

## Findings by severity

| Severity | Count |
|---|---|
| High | 1 |
| Medium | 4 |
| Low | 2 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [01-orientation.md](01-orientation.md) — `get_climate`, `get_field_status`, water baseline.
2. [02-regime-forecast-read.md](02-regime-forecast-read.md) — wet/dry state, rain bands, confidence.
3. [03-realized-vs-anchor.md](03-realized-vs-anchor.md) — daily precipitation against the Ames anchor.
4. [04-spell-sequencing.md](04-spell-sequencing.md) — coherent wet/dry runs, no whiplash.
5. [05-fieldwork-stress.md](05-fieldwork-stress.md) — trafficability and crop water stress.
6. [06-seasonal-outcome.md](06-seasonal-outcome.md) — yield and marketing settlement.
7. [07-profit.md](07-profit.md) — is the regime consequential to the score.

Verification: [verification.md](verification.md).
