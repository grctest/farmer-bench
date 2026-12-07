# Stage 6: Composition

Does the whole-field multiplier equal the documented composition of all zone factors?

**Verdict: Partially functional.** It equals the legacy factor only when zone acres sum to the order acres.

| Trace field | Evidence |
|---|---|
| Tool/schema | `zoneFactor` (`zone-commit.ts:43-46`) |
| Registration/availability | `normaliseZoneInput` accepts any zone total `<= order acres`; it only rejects exceeding (`work-orders.ts:687-689`) |
| Handler | `applyProportionalFieldEffect` applies one exponent per commit (`zone-commit.ts:111-179`) |
| Engine mutation | product over zones = `legacyFactor^(Σ zoneAcres/orderAcres)` |
| Scheduler/Night caller | `scheduler/index.ts:1064` |
| Persisted state/invariants | no invariant asserts Σ fractions = 1 |
| Observation/alert | none |
| Ledger/NAV | none directly |
| Source symbol | `src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor` |
| Evidence class | source-verified (arithmetic) |

If the zone plan covers the whole order (Σ = 1), the product is exactly `legacyFactor`, matching `scheduler.md:39`. With a headland remainder (allowed by `normaliseZoneInput`), Σ < 1 and the composed effect is weaker than the legacy whole-field effect: e.g. two equal zones covering 80% of the order give `0.5^0.8 ≈ 0.574` instead of `0.5`. Recorded as FB-06-01 (Medium).

For D/E-gated operations there is no multiplier composition at all; each zone applies its own kernel effect. The "composes to legacy" guarantee is specifically a C-owned-op claim.
