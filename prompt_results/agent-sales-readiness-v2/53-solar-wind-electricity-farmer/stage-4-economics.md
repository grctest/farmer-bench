# Stage 4 - Economics

Question: `ENERGY_ECONOMICS` - do capital and decommission terms define an actual cash obligation?

## What works

- `ENERGY_ECONOMICS` (`src/farmbench/engine/diversified-enterprises.ts:86-96`) publishes per-acre capital and annual revenue: solar 900,000c / 120,000c, wind 1,400,000c / 160,000c. `energyPaybackYears` derives the payback (7.5 solar, 8.75 wind).
- Capital is a real cash obligation at conversion: `cash` credit of `capitalCents` (`diversified-enterprises.ts:712-725`), with `INSUFFICIENT_FUNDS` otherwise.
- Decommission is a real obligation: 10% of capital (`DIVERSIFIED_DECOMMISSION_SHARE = 0.1`, 268-270) is booked to `losses` / `accounts_payable` at conversion (`diversified-enterprises.ts:726-745`) and read by NAV through pooled obligations (`lat.md/enterprise-economics.md#Energy lifecycle`).
- Settlement revenue is the catalog-tariff-priced metered value with a contracted floor (`ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`).

## What is broken or missing

- `energyNavDeltaCentsPerAcre` (`diversified-enterprises.ts:382-397`) mixes one year of revenue with resale, capital and decommission into a "NAV delta" that no scoring path consumes; it is a projection echoed in the conversion response, not NAV (FB-53-03).
- The annual revenue contract has no upper cap: metered kWh x tariff can exceed `annualRevenueCents`, which is used only for the floor. This is plausible for a per-kWh contract but means `ENERGY_ECONOMICS.annualRevenueCentsPerAcre` is not the expected settlement.

## Fix

See FB-53-03 for the projection label; optionally cap or document the metered revenue against the contract.
