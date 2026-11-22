# Stage 6 — Payback

This stage asks whether energy capital genuinely pays back over a season. It does not, and the engine already reports the reason: `energyPaybackYears` is capital divided by flat annual revenue — 7.5 years for solar and 8.75 for wind — against a 365-day scored horizon. The one-year NAV delta returned by the same module is negative even after settlement, so a single-season solar conversion is a value-destroying move no matter how good the radiation reading was.

## What works

- `energyPaybackYears` (`src/farmbench/engine/diversified-enterprises.ts:182-185`) is a real, deterministic helper: `capitalCentsPerAcre / annualRevenueCentsPerAcre`. For solar that is 900,000 / 120,000 = **7.5 years**; for wind 1,400,000 / 160,000 = **8.75 years**. It is published to the agent through `get_enterprise_status` (`diversification.ts:227`) and echoed in the `convert_field_to_energy` result (`:468`), so the agent is honestly warned. [[lat.md/enterprise-economics#Diversified enterprises]]
- `energyNavDeltaCentsPerAcre` (`:187-202`) is also real and reconciles the same inputs: `resale(60%) + annualRevenue − capital − decommission(10%)`. For solar: 540,000 + 120,000 − 900,000 − 90,000 = **−330,000 c/acre (−$3,300/acre)**; for wind: 840,000 + 160,000 − 1,400,000 − 140,000 = **−540,000 c/acre**. The `convert_field_to_energy` result multiplies this by acres (`:469`), so a 100-acre solar conversion reports a −$330,000 one-year NAV delta up front.
- The NAV model actually honours those components: `state.structures[].resaleValueCents` is a real NAV bucket (`src/farmbench/engine/scoring.ts:191-193`), the decommission payable lands in `obligations` via the ledger, and `settleEnergyContracts` books cash. The negative delta is therefore not an accounting artifact — it is what scoring will see. [[lat.md/scoring#NAV and outcomes]]
- `get_enterprise_status` also exposes `decommissionLiabilityCents` (`diversification.ts:232-234`), so the agent can track the liability the conversion created.

## What is broken or missing for an AI agent

- **F-06 — payback exceeds the entire benchmark horizon.** A 365-day season (`src/farmbench/core/calendar.ts:4,8`; [[lat.md/core-primitives#Calendar]]) cannot recover 7.5–8.75 years of capital. Because `energyNavDeltaCentsPerAcre` is negative even *with* one settlement, there is no acreage at which solar conversion raises terminal NAV within the scored year. The persona's "track capital payback" degenerates into "watch a known loss accrue." [[lat.md/validity-evidence#Baselines]]
- **Payback is computed from a flat contract, not radiation.** Since `annualRevenueCents` never reflects `solarMj` ([stage 5](stage-5-settlement.md)), the 7.5-year figure cannot improve in a high-radiation year or worsen in a low one. There is no sensitivity of payback to the environmental signal at all.
- **No multi-year accounting seam.** `lastSettledYearIndex` exists and the settlement tool is yearly, so the engine *could* model multi-year payback, but the 365-day score (`scoreFarmRun`, [[lat.md/scoring#NAV and outcomes]]) closes the year at one settlement. Nothing amortizes capital across years or credits unrecovered capital in terminal NAV beyond the 60%/30% resale haircut.
- **Forced-liquidation makes it worse.** Structures are haircut to 0.5 on the forced basis (`scoring.ts:345`) vs 1.0 holding (`:366`). If bankruptcy forces liquidation, the solar structure recovers only 30% of capital while the decommission payable remains, deepening the loss precisely when the agent needs liquidity. [[lat.md/scoring#NAV and outcomes]]

## How to fix

- Rebalance `ENERGY_ECONOMICS` (capital and/or metered revenue) so the one-year NAV delta can be non-negative for at least one technology, or introduce a capital-grant/cost-share receivable that offsets installation cost in the scored year. Record any new numbers in `SOURCE_REGISTER` / `PROVISIONAL_REGISTER` rather than as arbitrary constants. [[lat.md/catalog-domains#Registers and realism data]]
- Make `energyPaybackYears` radiation-sensitive: derive annual revenue from metered kWh ([stage 2](stage-2-radiation-signal.md), [stage 5](stage-5-settlement.md)) so high/low-radiation years change the payback estimate and the agent can act on forecasts.
- Add a multi-year or amortized NAV credit for unrecovered energy capital (e.g. a `remainingContractValue` receivable backed by the PPA), and verify it survives `forcedLiquidationNav` haircuts consistently.
- Add a regression test asserting that a 100-acre solar conversion with one settlement does not reduce terminal NAV once the economics are recalibrated, and publish the payback band in an energy lifecycle driver ([stage 7](stage-7-profit.md)).

## Evidence

Source-verified: `diversified-enterprises.ts:182-185,187-202,463-477`; `diversification.ts:227,232-234,468-469`; `scoring.ts:191-193,345,366`; `calendar.ts:4,8`; `validity-evidence.md#Baselines`. Runtime probe unavailable (environment EIO), see folder README.
