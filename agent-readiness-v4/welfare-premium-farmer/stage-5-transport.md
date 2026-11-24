# Stage 5 — Transport (v4)

**Still broken (WP-03).** `send_to_processing` still reads `transportCondition`/`transport` and applies a flat careful/poor/standard multiplier (`src/farmbench/tools/registry/markets.ts:1048-1070`); it does not call `transportWelfare`, so journey hours, shrink, mortality, `welfareDelta` and violation recording are absent, and the `DELIVERY_WELFARE_FLOOR` gate is skipped (floor defined at `engine/livestock-processing.ts:32`, enforced at `:345`).

**Works on the parallel path.** `manage_livestock processor_delivery` calls `transportWelfare` with `transportHours` and records `welfareDelta`/violations (`tools/registry/animal-care.ts:685-799`), so careful transport can earn a higher payout there.

**Fix.** Converge `send_to_processing` on the full transport model and sub-floor rejection. Source-verified, runtime not re-probed.
