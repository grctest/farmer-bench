# Stage 4 — Economics

`ENERGY_ECONOMICS` is live, not dead code: it drives capital, annual revenue, payback and NAV-delta reporting through four production callers, and decommission is a real balance-sheet obligation that reduces NAV. However the shipped docs describe settlement as "contracted revenue paid once per year" and never mention the metered generation, the 40% floor, the condition derate, or the fixed 8760-hour wind assumption, so the persona's "flat revenue" premise is a documentation mismatch rather than an accurate reading of current code.

## What works

- `ENERGY_ECONOMICS` (`src/farmbench/engine/diversified-enterprises.ts:72-80`: solar 900,000/120,000 cents, wind 1,400,000/160,000) is read by `convertFieldToEnergy` (`:396`), `energyPaybackYears` (`:220-223`), `energyNavDeltaCentsPerAcre` (`:225-241`) and re-exported through `get_enterprise_status` (`diversification.ts:8,252-261`). Unit test `p1-enterprise-arbitration.test.ts:130-131` asserts 7.5-year solar payback and negative NAV delta.
- Decommission is defined as 10% of capital (`DIVERSIFIED_DECOMMISSION_SHARE = 0.1`, `:175`), computed at `:422-424`, posted to `accounts_payable` at `:434-450`, summed by `diversifiedDecommissionLiabilityCents` (`:243-250`, live caller `diversification.ts:262-263`), and subtracted from NAV via `outstandingObligationsCents` (`scoring.ts:758-763`). It is a real, NAV-relevant obligation, not a note.
- Energy economics and the liability total are observable before and after conversion through `get_enterprise_status` (`diversification.ts:226-268`). [[lat.md/enterprise-economics]]

## What is broken or missing for an AI agent

- **Docs contradict the implemented economics.** `lat.md/enterprise-economics.md:47` says `settleEnergyContracts` "pays contracted revenue at most once per year", with no mention of `ENERGY_METER_PROFILES`, `energySeasonSolarMjTotal`, `energyKwhForDay`, the 8 cents/kWh price, the 40% floor, or structure-condition derating. A doc-grounded agent (and an auditor adopting the prompt's lens) will model flat 120,000/160,000 cents per acre, but a 40-acre solar site actually settled 5,444,440 cents on seed 1 in a direct probe — above the 4,800,000-cent flat figure. [[lat.md/validity#Calibration and performance]]
- **Payback/NAV-delta figures are static catalogue math, not linked to realized settlement.** `energyPaybackYears` and `energyNavDeltaCentsPerAcre` (`:220-241`) use only the constants and never read `lastSettledKwhGenerated` or condition, so a weather-derated year is invisible in the advertised payback.
- **The "priced labour" claim in the docs is unmet for conversion.** `lat.md/enterprise-economics.md:45` groups energy with "priced capital, labour and obligations", but `convertFieldToEnergy` posts only capital and decommission (`:425-450`) — no labour debit (unlike `hostAgritourism` at `:324-355`).

## How to fix

- Update [[lat.md/enterprise-economics]] to describe the metered path precisely (solar from season solar MJ × capacity × performance ratio ÷ 3.6 × 8 cents/kWh; 40% contracted floor; wind fixed 8760 h; condition derate once per year), with source-symbol links to `:94-95,98-107,562-593`.
- Feed realized `lastSettledKwhGenerated`/`conditionFactor` into the status payback readout, or rename the static figures clearly as "published band" values.
- Either add a priced labour posting for conversion or narrow the doc claim to capital and decommission.

## Evidence

Source-verified: `diversified-enterprises.ts:72-95,173,220-250,390-450,562-593`; `diversification.ts:8,252-263`; `scoring.ts:758-763`; `lat.md/enterprise-economics.md:43-47`. Direct seed-1 engine probe (synthetic rich state, day 365): solar revenue 5,444,440 cents vs 4,800,000 flat annual figure; kwhGenerated 680,555; floor share 0.4. Wiki: [[lat.md/enterprise-economics]], [[lat.md/validity#Calibration and performance]].
