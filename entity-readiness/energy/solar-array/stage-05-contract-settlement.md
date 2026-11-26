# Stage 05 — Contract settlement — solar array

Gate classification: **Pass for once-only posting; Partial for floor verification by counterfactual (source arithmetic only)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: at most one settlement per site per year | `diversified-enterprises.ts#settleEnergyContracts:734-746`, stamp `:831` |
| source-verified: private 40% floor and 8¢/kWh tariff | `diversified-enterprises.ts#ENERGY_CONTRACTED_FLOOR_SHARE:103`, `#ENERGY_REVENUE_CENTS_PER_KWH:102` = `power-system.ts#POWER_BUY_CENTS_PER_KWH:38` |
| source-verified: revenue = max(floor, metered) | `diversified-enterprises.ts#settleEnergyContracts:781-790` |
| source-verified: second call returns `ALREADY_SETTLED` | `diversified-enterprises.ts:738-746`; code registered in `tool-codes.ts` |
| source-verified: one balanced cash posting | `diversified-enterprises.ts:796-808`, `ledger.ts#postLedgerEntry` |
| source-verified: tool forwards no caller price/kWh | `diversification.ts#settle_energy_contracts:125-164` |
| committed-artifact: "pays contracted revenue at most once per year" | `lat.md/enterprise-economics.md#Diversified enterprises:47` |

## Full implementation trace

Public tool/action: `settle_energy_contracts` (markets, M/A/E, order 132).
Schema/registration: single entry in `diversification.ts`; generated closed schema with no price/kWh properties; `TOOL_REGISTRY` uniqueness asserted.
Availability: present in M/A/E even with no sites; rejection is `NO_ENERGY_SITES` + `enablingTool: 'convert_field_to_energy'`, not an opaque failure.
Handler → engine mutation: handler derives all weather state-side and calls `settleEnergyContracts(state, clock, {solarMjSeasonTotal, windMultiplier})`. Engine filters sites whose `lastSettledYearIndex !== clock.yearIndex`; if none and sites exist, returns `ALREADY_SETTLED` with no ledger posting.
Engine mutation: for each due site, computes `meteredCents`, `floorCents = round(annualRevenueCents × 0.4)`, `revenueCents = max(floorCents, meteredCents)`, posts once, stamps `lastSettledYearIndex`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`, then credits the export meter with `round(0.5 × kwhGenerated)`.
Scheduler/Night: no automatic annual settlement in Night; the agent must call the tool. There is no settlement deadline in `buildObservation` or `namedDeadlines`.
Observation/alert: `get_enterprise_status` exposes `lastSettledYearIndex`; `profit-opportunities.ts#sell_power_export:351` incorrectly advertises `settle_energy_contracts` as the way to settle an existing meter (F-08).
Ledger/NAV/settlement: one posting per call; cash recomputed from ledger; NAV follows cash plus structure value and the decommission payable.
Invariants: `assertStateInvariants` enforces ledger/cash equality on the next tick; no invariant asserting one settlement per site-year beyond the stamp.
Evidence class: source-verified; counterfactual arithmetic below is source-derived, not probed.

## Counterfactual arithmetic (source-derived)

For 1 solar acre, floor = 120,000 × 0.4 = **48,000¢**. With the Ames anchor mean (15.3 MJ/m²/day × 365 days) and PR 0.8: ~14,900 kWh → ~119,000¢ metered, so above floor. Halving irradiation or reducing condition to 35% drops metered below the floor, where revenue stays 48,000¢. A second call in the same year returns `ALREADY_SETTLED` and posts nothing. These are code-derived bounds, not runtime results.
