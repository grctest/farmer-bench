# Stage 4 — Economic threshold

## Contract

`economicThresholdPressure` must feed a treatment decision, not only a publication.

## Implementation and live-caller chain

`pests.ts:642-...` computes a cost/efficacy/yield-loss threshold. `wildlifeTreatmentDecision` (`engine/wildlife.ts:301-349`) calls it at `:332` and combines it with observed pressure into `treat`. Callers: `installWildlifeControl:601` (enforced only when `options.requireEconomicPayback === true`, `:607-609`) and `wildlifeFieldFactor:450` (damage floor).

## Evidence

- **source-verified:** both caller chains.
- **runtime-probed:** seed 1 deer fence threshold 0.067, netBenefit −5200¢/acre; default install `OK`, `enforcePayback=true` → `BELOW_ECONOMIC_THRESHOLD`.

## Verdict

**Partial — [H1](findings-and-fixes.md):** the threshold is computed and consulted, but a default tool call still buys a negative-payback control.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
