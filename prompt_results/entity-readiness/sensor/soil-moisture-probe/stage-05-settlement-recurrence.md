# Stage 5 — Settlement and recurrence

Verifies zone water/energy post once, persist through tick/year boundary and survive NAV/invariants.

| Claim | Evidence | Class |
|---|---|---|
| Per-zone settlement | `engine/variable-irrigation.ts#settleVariableIrrigation:99-126` apportions applied mm by zone acres × VRI factor | source-verified |
| Live caller once | `engine/water-rights.ts:1200` calls it from `applyIrrigateCompletion`; the work order completes once | source-verified |
| Persisted on field | `withIrrigationSettlement:128-134` writes `field.vriSettlement` | source-verified |
| Cash/energy once | irrigation work order posts water/energy expense through the single completion path | source-verified |
| NAV residual once | `sensorCapitalCents` (`scoring.ts:232-238`) counts active sensors at/below cost | source-verified |
| Invariants survive | water rights bounded by `usedMl ≤ annualLimitMl` (`lat.md/invariants.md`) | source-verified, committed-artifact |

**Trace:** completed irrigation → `settleVariableIrrigation` → field zones + expense → tick/year boundary → NAV.
**Verdict:** PASS.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **settlement recurrence**, the current source is partially functional: `engine/info-sensors.ts#publishedSensorNoiseMultiplier/#duplicateActiveSensor/#sensorResidualCents/#marketSensorMultiplier`, `engine/info-subscriptions.ts#pruneExpiredSubscriptions/#hasActiveSubscription`, `engine/automation-assets.ts#sellAutomationAsset`, `engine/sensor-irrigation.ts:58`, `engine/scoring.ts#computeNav`, `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`. The open item on this stage is MD-01/YM-02 (Duplicate active-sensor installs are not refused). No runtime provider or full test suite was run.
