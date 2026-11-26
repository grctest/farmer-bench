# Stage 6 — Pricing and reputation (fixed fee, accuracy/bias, multiplier chain)

**Gate verdict:** Effective = partial (chain computed from state but not settled into a decision); economical = fail. **Stage: partially functional**.

## Question

Is 2,000¢ fixed and not caller-adjustable, do 0.82/0.01 and free 0.78/0.55 shape quality, is `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate` computed from state, and can a standing band mint a free subscription?

## Evidence matrix

| Claim | Status | Source symbols (file:line) | Evidence class |
|---|---|---|---|
| Fee 2,000¢ fixed | Holds — catalog constant, no price argument in handler | `info-network.ts:120-128`; `info-advice.ts:113-128` | source-verified |
| Accuracy/bias shape the read | Holds for the scalar: `adviceObservation` spread = 1 − accuracy, bias shifts value | `info-network.ts#adviceObservation:297-328` | source-verified |
| Free alternatives distinct and quality-shaped | Holds — 0.78 / 0.55 used by same `adviceObservation` | `info-network.ts:49-68,297-328` | source-verified |
| Full multiplier chain computed from state | Holds — weather sensor, weather-kind subscription, source quality, knowledge flags, clamped [0.15,1] | `info-advice.ts:162-185`; `info-sensors.ts#weatherSensorMultiplier:203-209`; `info-subscriptions.ts#adviceSubscriptionMultiplier:209-232`; `info-network.ts#adviceQualityMultiplier:350-358,#adjustedRiskRate:504-516` | source-verified |
| Multiplier changes a settled/economic variable | **Does not hold** — changes noise of a value no consumer reads | `info-advice.ts:187-204,253-271`; grep callers | source-verified |
| Standing band can mint a free subscription | **Does not hold** — no reputation/standing input in `subscribe`/`get_advice` | `info-economy.ts:413-498`; `info-advice.ts:54-272` | source-verified |
| Reported error band reflects paid fidelity | **Does not hold** — band uses published accuracy/bias/value only | `info-network.ts:314-318` | source-verified |

## End-to-end trace

| Step | Detail | Symbol / location | Class |
|---|---|---|---|
| Public tool / schema | No `costCents`/`fee`/`price` arg accepted on `get_advice` or `subscribe` | `input-schema-fallbacks.json#get_advice/#subscribe` | source-verified |
| Registration / availability | Engine-derived pricing in handler; no availability predicate | `info-advice.ts:113-128`; `info-economy.ts:413-465` | source-verified |
| Handler | `fidelityMultiplier = clamp(sensor × subscription × adviceQuality × adjustedRiskRate)`; `stalenessMultiplier = 1 + lag×0.15` | `info-advice.ts:162-203` | source-verified |
| Engine mutation | Fee posting; fidelity is response-only metadata (`observationFidelity`) | `info-advice.ts:208-270` | source-verified |
| Scheduler / Night caller | None | — | source-verified |
| Persisted state / invariants | No fidelity/pricing seam persisted; ledger invariant holds | `invariants.ts:698-709` | source-verified |
| Observation / alert | `accuracy`, `bias`, `conflictOfInterest`, `observationFidelity` in response; none in `buildObservation` | `info-advice.ts:266-270` | source-verified |
| Ledger / NAV settlement | 2,000¢ or 18,000¢ debit; NAV via cash | `info-advice.ts:208-224`; `info-common.ts:61-80`; `scoring.ts:508` | source-verified |

## Findings

- **PWS-07 (Medium)**: `errorBand` ignores the paid fidelity chain, so the advertised precision benefit is unobservable.
- **PWS-05 (High)**: `advisedLagDays` is not source-scoped — weather_premium's lag reduction leaks to uncovered market advice (historical F1).
- **PWS-06 (Medium)**: `adviceSubscriptionMultiplier` default branch grants `advisory` fidelity to unmatched kinds regardless of `coveredSourceIds`.

Runtime: **not re-probed**. Arithmetic is source-verified; no seed-1 A/B run was performed.
