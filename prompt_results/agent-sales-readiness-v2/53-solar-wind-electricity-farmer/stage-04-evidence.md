# Stage 8: Settlement and evidence

## What lands where

| Value | Where it lands | Source | Evidence |
| --- | --- | --- | --- |
| Contracted energy revenue | `cash` + `other_income` | `engine/diversified-enterprises.ts:845-857` | source-verified |
| Exported share | `extendedSystems.power.exportMeterKwh` | `engine/diversified-enterprises.ts:820, 907-909` | source-verified |
| Export credit | `cash` + `other_income` on `sell_power_export` | `engine/power-system.ts:666-678` | source-verified |
| Structure value | `structures[].resaleValueCents` (NAV) | `registry/diversification.ts:675-685` | source-verified |
| Decommission liability | `accounts_payable` (NAV liability) | `engine/diversified-enterprises.ts:628-644` | source-verified |
| Liability cash-out | only `retire_enterprise` | `registry/diversification.ts:721-739` | source-verified |
| Biogas/energy NAV slice | `energyExport` in observation | `engine/observe-views.ts:1267-1278` | source-verified |

## Verdict for the stage

**Partially functional.** Real money lands in cash for metered energy and for grid exports, and NAV carries both the structure asset and the decommission payable. But the "evidence" is not a self-contained 365-day loop:

- Settlement is manual; nothing settles on a due day, so a fixed-seed year only shows value if the agent calls `settle_energy_contracts` and `sell_power_export`.
- Settlement uses a full 365-day weather sum on any day, so the year's value can be collected before the season is experienced (`engine/diversified-enterprises.ts:281, 804-812`; `registry/diversification.ts:269-284`).
- The decommission liability is cosmetic in the cash sense: it affects NAV at conversion but is never settled by the passage of time or end of life.

This is not a runtime-probed result; it is source-derived. With seed 42, the current ruleset, "standard diversified farm" and a 365-day horizon, the arithmetic shows conversion is affordable only if cash >= capital, and the weather-dependent market leg dominates the floor for both technologies (see `verification.md`).
