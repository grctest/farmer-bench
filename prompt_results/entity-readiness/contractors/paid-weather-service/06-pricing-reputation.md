# Stage 6 - Pricing and reputation

**Gate (Effective):** the 2,000¢ fee is fixed and not caller-adjustable; accuracy 0.82 / bias 0.01 and free alternatives 0.78 / 0.55 shape quality; the fidelity chain is computed from state; no standing band mints a free subscription or bypasses the fee.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Fee fixed by catalog | `visitCostCents = advisedVisitCostCents(source.id, source.costCents, ...)`; `source.costCents` comes from `PUBLISHED_ADVICE_SOURCES`, and the closed schema has no cost argument (`src/farmbench/tools/registry/info-advice.ts:446-451`, `:247-271`) | source-verified |
| Coverage-based waiver only | `advisedVisitCostCents` returns 0 only when an active subscription's `coveredSourceIds` includes the source (`src/farmbench/engine/info-subscriptions.ts:175-186`) | source-verified |
| Multiplier chain from state | `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier × adjustedRiskRate(1, knowledgeFlags)`, clamped to `[0.15,1]` (`info-advice.ts:545-569`); constituent helpers all read `state.extendedSystems.infoNetwork` or published catalog tables | source-verified |
| Published quality numbers | `adviceBiasScore = clamp(accuracy-bias)`, `adviceConflictDiscount = 0.9` only for sellers, `adviceQualityMultiplier = clamp(biasScore × conflict)` (`src/farmbench/engine/info-network.ts:470-498`); paid source is non-conflicted so 0.81 | source-verified |
| Knowledge flags reduce fidelity, not field risk | `adjustedRiskRate` applies `KNOWLEDGE_FLAG_REDUCTION` to a rate, documented "its live consumer is advice fidelity only" and `appliesTo: 'advice-fidelity'` (`info-network.ts:635-656`, `:659-687`) | source-verified |
| Sensor/subscription fidelity is state-derived | `weatherSensorMultiplier(info.sensors, current)` and `adviceSubscriptionMultiplier(info.subscriptionRecords, source.kind, current, source.id)` (`info-advice.ts:545-556`; `info-subscriptions.ts:256-295`) | source-verified |
| No standing-based waiver | `standingRating`/`advisorAdvice` are computed for display only (`info-advice.ts:379-388`, `:734-735`); no `adjustReputation`/`reputationBand` call in the advice or subscribe handlers | source-verified |
| Subscription fee not caller-set | `subscribe` rejects caller `noiseMultiplier` and derives `offer.costCents` from `subscriptionDefinition` (`src/farmbench/tools/registry/info-economy.ts:477-508`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `get_advice` result publishes `costCents`, `publishedCostCents`, `subscriptionWaiver`, `accuracy`, `bias`, `conflictOfInterest`, `observationFidelity`, `marketSensorMultiplier`, `standingEffect: 'none'` (`info-advice.ts:736-773`).
- **Registration/availability predicate:** as stage 1.
- **Handler:** `infoAdviceToolEntries[0].invoke`; `subscribe` in `infoEconomyToolEntries`.
- **Engine mutation:** ledger 2,000¢; no standing/reputation field written by either handler.
- **Scheduler/Night caller:** `advanceAdviceNight` for fidelity-derived signal delivery at Night.
- **Persisted state and invariants:** `assertSubscriptions` bounds catalog ids, unique records, cost and noise multiplier (`lat.md/invariants.md:29`, committed-artifact); `assertSensingMarketingWaterState` bounds `infoNetwork.subscriptions` (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:583-595`).
- **Observation/alert:** `adviceSources`, `knowledgeFlags`, `coveredSourceIds` with `enablingTool: subscribe` (`observe.ts:4145-4157`).
- **Ledger/NAV settlement:** `professional_fees` expense reduces NAV once; standing-neutral.
- **Exact source symbols:** `advisedVisitCostCents`, `adviceQualityMultiplier`, `adviceBiasScore`, `adviceConflictDiscount`, `adjustedRiskRate`, `weatherSensorMultiplier`, `adviceSubscriptionMultiplier`, `standingRating`.
- **Evidence class:** source-verified.

## Assessment

**Pass.** Pricing is catalog-owned, the fidelity chain is fully state-derived, the free-source quality numbers are distinct, and no standing band or caller argument can waive the fee. Note the fidelity chain changes the information band and storm observation, not the frost decision variable (PW-H1).
