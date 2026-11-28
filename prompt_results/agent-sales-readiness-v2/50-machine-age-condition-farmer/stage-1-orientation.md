# Stage 1 — Orientation

`get_machinery_status` exposes every age/condition/value input, but `buildObservation` does not promote a machine decision to the agent.

**Verified `[SV][RP]`.** `tools/registry/machinery.ts:858-866` publishes `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears` and `conditionAtResaleCents`, plus `condition` and `engineHours` from state. Seed-1 probe confirmed the values for `utility_tractor_75` (resale 1,800,000; full 2,769,231; saleQuote 337,500; estimatedAgeYears from hours).

**Gap `[SV][RP]`.** Seed-1 `sales` observation contained only `energyExport`; no machine valuation opportunity is published there.

**Fix.** Add a machinery valuation slice with `enablingTool:'get_machinery_status'` and a sell hint.
