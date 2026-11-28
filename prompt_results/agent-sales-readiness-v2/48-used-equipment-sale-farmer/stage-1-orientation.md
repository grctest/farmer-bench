# Stage 1 — Orientation

The machine read tool publishes all valuation inputs the agent needs before a sale.

**Verified `[SV][RP]`.** `get_machinery_status` (`tools/registry/machinery.ts:706`) maps each machine at `:858-866` with `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `estimatedAgeYears`, `conditionAtResaleCents`, plus `condition` and `engineHours`. Seed-1 probe confirmed these fields for `utility_tractor_75` (condition 65, hours 3200, resale 1,800,000, full 2,769,231, saleQuote 337,500).

**Gap `[SV][RP]`.** The headline `get_observation` sales slice does not include machine sale opportunities; seed-1 `sales` contained only `energyExport`. The agent must know to call `get_machinery_status`.

**Fix.** Add a machinery sale slice with `machineId`, condition, resale and `enablingTool:'sell_machine'`.
