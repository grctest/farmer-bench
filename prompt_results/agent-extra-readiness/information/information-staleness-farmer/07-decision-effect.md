# Stage 7 — Decision effect

Refreshing a stale imagery item changes a real per-zone irrigation multiplier; one cross-year gate is stricter than freshness. **Works with seam — finding F3.** [source-verified]

- `applyImageryPrescription` calls `setVariableIrrigation` with `advice.irrigationFactor` per management zone and posts a real `PRESCRIPTION_COST_CENTS` ledger debit (`src/farmbench/engine/imagery.ts:305-343`); `imageryAdvice` derives factors only from the stored noisy reading (`:247-256`). So a refreshed, fresh reading changes the applied values.
- Seam: the same function requires `order.orderedYearIndex === clock.yearIndex` in addition to `imageryFresh` (`imagery.ts:268-273`). A reading still valid under `infoNotExpired` but created in the prior year is rejected as `PRECONDITION_FAILED` with `enablingTool:'order_imagery'` — a stricter calendar-year gate that can force an unnecessary refresh. [source-verified]

Verdict: refresh is functional; the extra year gate is over-strict.
