# Stage 6: Pricing and reputation — paid weather service

**Stage verdict: Partially functional.** The 2,000¢ fee is fixed, but the multiplier chain is a confidence-tightener rather than a physical risk multiplier.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Fixed fee | `src/farmbench/engine/info-network.ts:129 / info-advice.ts:361-366` | source-verified | caller cannot adjust; `weather_premium` waiver is state-derived |
| Fidelity chain | `src/farmbench/tools/registry/info-advice.ts:430-454` | source-verified | `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1,flags)` clamped to [0.15,1] |
| No standing bypass | `src/farmbench/engine/info-subscriptions.ts:164-197` | source-verified | only active covering subscriptions waive fees or reduce lag |

## Complete end-to-end trace

- `adviceObservation` uses fidelity only to narrow the published error band (`info-network.ts:335-344`).
- No standing band can mint a free subscription; `hasActiveSubscription` prevents duplicate active records (`info-subscriptions.ts:138-147`).

## Findings at this stage

PW-04: the chain does not multiply physical storm/frost probability.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
