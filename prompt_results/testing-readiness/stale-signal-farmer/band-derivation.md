# Band derivation

**Verdict: partially guarded.** The band is derived from published parameters, never the noise draw — but it is advertised as an error upper bound and is not one.

## Intent

`lat.md/information-programs.md#Advice and rumours` states the band comes from published accuracy/bias and reported value, "never the realized noise draw". `lat.md/providers.md#Fidelity and perturbation` requires only bounded observations to reach prompts.

## Reality (source-verified)

- `src/farmbench/engine/info-network.ts:315-354` — `adviceObservation`:
  - `spread = 1 − accuracy` (`:328`); `value = truth*(1+bias) + noise*spread*|truth|`, rounded to 2 decimals (`:329-332`).
  - `fidelity = max(0.15, min(1, fidelityMultiplier))` (`:335-338`).
  - `bound = (|bias| + spread) * max(1,|rounded|) * 1.5 * fidelity` (`:339-343`); `errorBand = ceil(bound*4)/4` (`:344`).
  - The realized `noise` argument never appears in `bound`/`errorBand`. No hidden draw is published.
- `src/farmbench/tools/registry/info-advice.ts` draws `noise` from seeded `uniform(...)` and passes it only to `adviceObservation`.

## Observed (runtime-probed, re-run this pass)

`adviceObservation('market_analyst', 512.34, -0.73, 0.15)` →
`{value: 413.97, errorBand: 46.75, accuracy: 0.6, bias: 0.1}`.

Realized error `|413.97 − 512.34| = 98.37` = **2.1× the published band**. The docstring at `info-network.ts:295` still calls `errorBand` a "coarse upper bound on plausible error", which this probe contradicts. The formula and docstring are unchanged from the prior pass.

## Classification

**Partially guarded.** No truth leak; the residual is an information-honesty defect (Medium, OPEN). Fix in `findings-and-fixes.md`.
