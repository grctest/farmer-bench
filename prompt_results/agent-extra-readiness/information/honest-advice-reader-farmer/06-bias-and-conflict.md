# Stage 6 — Bias and conflict

**Question:** do the bias/conflict/quality helpers only adjust opinion, or do they leak ground truth?

**Source-verified — they only shape fidelity/opinion.** `src/farmbench/engine/info-network.ts#adviceBiasScore` (lines 357-362) returns `clamp(accuracy − bias, 0, 1)`; `#adviceConflictDiscount` (365-368) returns 0.9 for input-selling sources; `#adviceQualityMultiplier` (376-384) folds both into a 0.15–1 multiplier. None of them reads engine state or returns a hidden value.

**Live caller:** `src/farmbench/tools/registry/info-advice.ts:445-454` multiplies `sensorMultiplier × subscriptionMultiplier × adviceQualityMultiplier(source.id) × adjustedRiskRate(1, knowledgeFlags)` into `fidelityMultiplier`, which feeds both the noise term (line 465-481) and the error band (line 482-487). `adviceConflictDiscount` is also re-exported through `public/engine-misc.ts`/`public/engine.ts` (barrels only, no separate production consumer).

The conflict flag itself is published openly as `conflictOfInterest` in both catalog projections and `AdviceObservation`. `topic=buyer_reputation` returns an existing `standingBand` derived from persisted reputation (`info-advice.ts:621-623`), not hidden truth, and `chargeAdviceHours`/`postLedgerEntry` change cash/hours only.

**Verdict:** functional; helpers adjust opinion strength, never disclose truth. No finding.
