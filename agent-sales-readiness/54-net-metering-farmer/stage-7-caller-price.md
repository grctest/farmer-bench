# Stage 7 — Caller price

The stage asks: if a power-sale tool exists, is a caller-supplied price rejected in favour of the engine quote? Since **no power-sale tool exists (F-01)**, the check is vacuous for net metering — but the codebase's general sale paths do implement caller-price rejection, and the only energy-revenue tool uses an engine-derived price. One caveat: that tool accepts a caller-supplied `seed` that changes metered kWh, a generation-contract concern noted but kept out of scope. [[lat.md/enterprise-economics#Chains and sale paths]]

## What works

- General sale pricing is engine-authoritative. `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:101-109`) documents that neither lot settled value nor market grade price "can be set by a sale caller, so no caller mark can mint money through this path"; `sell_product` (`markets.ts:92-93,1038`) settles finished goods at catalog prices and ignores caller price args, reporting them as `ignoredArgs` (`:1063-1076`). [[lat.md/events-markets#Markets and prices]]
- The only energy-revenue tool, `settle_energy_contracts` (`diversification.ts:107-142`), does **not** accept a price argument; it calls `settleEnergyContracts` with `seasonSolarMj` derived from weather (`diversification.ts:114-130`) and `settleEnergyContracts` prices at the module constant `ENERGY_REVENUE_CENTS_PER_KWH = 8` (`diversified-enterprises.ts:94,581-583`). No caller rate can override it.

## What is broken or missing for an AI agent

- **There is no power-sale price to reject (F-01).** A caller cannot attempt a price mark on a nonexistent tool, so the anti-mint guarantee is trivially satisfied rather than demonstrated. This is not a passing result for the persona's goal.
- `settle_energy_contracts` accepts a caller-supplied `seed` (`diversification.ts:114`) that feeds `weatherForRunDay` solar totals and therefore `kwhGenerated`/`revenueCents` (`:115-130`, `diversified-enterprises.ts:576-591`). Under the guardrails this is a solar/wind generation-contract nuance (out of scope), but it is a live caller-controlled input to revenue and is worth flagging if a net-metering tool is modelled on this pattern: ensure the *price* is engine-derived and the *metered quantity* is state-derived, not caller-seeded.

## How to fix

- When adding a net-metering sale tool, design the handler like `sell_product`/`settledLotPriceCents`: derive the tariff from `PowerState.exportTariffCentsPerKwh` set by the engine, ignore and report any `price`/`rate`/`priceCentsPerKwh` caller arg, and add a regression test that a spoofed price cannot change cash.
- Ensure exported kWh comes from a state meter, not a caller argument or caller-supplied seed.

## Evidence

Source-verified: `market-sale-paths.ts:101-109`; `markets.ts:92-93,1033-1076`; `diversification.ts:107-142(114-130)`; `diversified-enterprises.ts:94,576-591`. No power-sale tool found by registry scan (Stage 6). See [[lat.md/validity#Exploits, metamorphic, and counterfactual]] for the anti-mint gate context. Probe: no live model provider used; no fabricated price-rejection result.
