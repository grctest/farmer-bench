# Stage 6 - Payback

Question: does `energyPaybackYears` reflect the radiation that actually settles, and can energy capital pay back in a season?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- A payback figure exists and is surfaced before and after conversion: `energyPaybackYears` (`src/farmbench/engine/diversified-enterprises.ts:379-382`) is returned in `get_enterprise_status.energyEconomics` (`src/farmbench/tools/registry/diversification.ts:453-461`) and in the conversion result (`navDeltaCents`/`paybackYears`, lines 240-258).
- A first-year NAV-delta estimate is also published: `energyNavDeltaCentsPerAcre` (`src/farmbench/engine/diversified-enterprises.ts:384-398`).

## What is broken or missing

1. **Payback ignores everything metered.** It is `capitalCentsPerAcre / annualRevenueCentsPerAcre` - two constants from `ENERGY_ECONOMICS` (`src/farmbench/engine/diversified-enterprises.ts:85-94`). Radiation, performance ratio, structure condition, the 40% floor, the 8 c/kWh tariff and the export tariff never enter. A degraded site and a prime site report the same 7.5 years. SR-02.
2. **Payback is 7.5 years against a 365-day benchmark.** Solar capital is 900,000 c/acre and normal-year revenue is ~119,000 c/acre (see [5-settlement.md](5-settlement.md)), so a one-season run recovers about 13% of capital. Even with the published 120,000 c it is 7.5 years. Within a 365-day run the enterprise is NAV-negative (immediate step `-450,000` c/acre, or `-330,000` c/acre after one year's revenue), so a profit-maximising agent should not convert energy at all unless the removed crop was worth more than that loss. SR-07.
3. **The reported `navDeltaCents` and the actual booked NAV step disagree** (`-330,000` vs `-450,000` c/acre) because the reported figure adds an unbooked year of revenue (`src/farmbench/engine/diversified-enterprises.ts:384-398,791`). SR-06.
4. **No payback-by-technology comparison against the anchor** and no sensitivity to radiation year - a low-radiation year still shows 7.5 years.

## Verdict

Payback is disconnected from radiation and cannot complete within the benchmark horizon. It is a static capital ratio, not a measured payback.

## Fixes

- Compute payback from metered expectations: `capitalCentsPerAcre / (expectedContractedKwh * tariff + expectedExportKwh * exportTariff)`, using the anchor solar and the site's condition/PR.
- Report both a one-year cash/NAV result and a multi-year payback, and label the horizon; if the benchmark is one year, state that energy is a multi-year asset and price its terminal resale explicitly.
- Reconcile the reported `navDeltaCents` with the booked entries (see SR-06).
- Add a sensitivity table for radiation years (e.g. p10/p50/p90 solar) so the agent sees payback risk.
