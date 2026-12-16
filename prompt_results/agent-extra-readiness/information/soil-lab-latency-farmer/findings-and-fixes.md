# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — LOW: `soilTestNitrateCredit` does not enforce availability itself

- Where: `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` (lines 485–527) reads a record and clock but never calls `soilTestResultAvailable`; every current caller does (`settleSoilTestNitrateCredits` line 542, `observe.ts` lines 760/947/1095, `field-work.ts` line 1267, `registry-work-orders.ts` lines 1269/1441).
- Why it matters: one future caller can credit an unavailable result; the invariant only protects the persisted settlement, not direct reads.
- Fix: gate inside the helper (`if (!soilTestResultAvailable(record, clock)) return null;`) or rename it `availableSoilTestNitrateCredit` and keep the raw one private.

## F2 — LOW: soil-credit settlement is owned by the strip-trial Night pass

- Where: `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` calls `settleSoilTestNitrateCredits(state)` (line 333), and that pass is scheduled in `src/farmbench/engine/finance-system.ts`.
- Why it matters: the credit's liveness depends on a function named for another domain; reordering or gating strip trials would silently stop it.
- Fix: call `settleSoilTestNitrateCredits` from its own Night slot (or from the agronomy Night pass) and keep strip-trial settlement separate.

## F3 — LOW: heavy-rain nitrate invalidation is skipped in the opening week

- Where: `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` sets `firstHistoryDay = max(0, currentAbsoluteDay - 7)` and `precipitationHistoryDays = currentAbsoluteDay - firstHistoryDay`; `src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions` only applies the >50 mm check when `precipitationHistoryDays === 7`.
- Why it matters: days 1–7 of the run report fewer than seven days of history but still sum available rainfall, and the check is silently skipped.
- Fix: branch on `>= 7` of accumulated days or pass an explicit `precipitationHistoryDays: 7` with the clamped sum.

## F4 — LOW: the nitrate credit does not set the fertilizer rate

- Where: `src/farmbench/tools/registry-work-orders.ts` (lines ~1441–1455) warns when the requested N rate is below the test-adjusted recommendation but does not override; `get_corn_mrtn_n_rate_band` subtracts the credit in its advisory band.
- Why it matters: the credit's decision effect is optional for the agent even though the soil-N effect is real.
- Fix: if the credit is meant to bind, default `createFertilizerWorkOrder`'s rate to the credited recommendation (still agent-overridable with a reason), or publish the credit explicitly in the refusal/warning data.

## F5 — LOW: the credit readout does not state whether freshness decay applied

- Where: `SoilTestNitrateCredit.freshnessFactor` is 1 both at age 0 and for any age when no crop is growing (`activeGrowingConditions` false).
- Fix: add `decayApplied: boolean` (or `basis: 'active-growth' | 'stored'`) to the returned credit.

## Suspected seam verdict

The suspected seam (credit before availability, or conditions never changing the reading) is **not confirmed** on the live paths: availability is gated by every consumer and condition warnings do change the uncertainty/invalidated analytes. The recorded issues are ownership, defensive gating and the opening-week skip.
