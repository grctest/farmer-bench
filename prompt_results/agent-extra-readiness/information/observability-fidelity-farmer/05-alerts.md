# Stage 5 — Alerts

**Question:** do alerts leak fidelity-derived values or hidden canonical truth?

## What works

- Alerts originate from `src/farmbench/engine/observe-alerts.ts` on canonical state; the engine cannot import the observability layer, so no fidelity-derived value reaches alert construction. `applyObservability` only removes/dims alerts in the projected prompt view (`lat.md/providers.md#Fidelity and perturbation`: `delayed` keeps only expired alerts; `noisy` may add an ambiguous alert). **[source-verified]**

## What is broken / missing

- Alerts *in read payloads* pass through the same `projectValue` path as other read data (Stage 4), so an alert array under a `MISSING_RECORD_KEYS` key can be thinned at `missing`. That is view perturbation, not canonical leakage; no hidden canonical truth is revealed. **[source-verified]**

## How to fix

- None for canonical leakage. If exact alert parity is required, apply F1's fix (remove read-payload projection).
