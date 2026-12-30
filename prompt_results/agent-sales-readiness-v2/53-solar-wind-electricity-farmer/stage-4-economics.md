# Stage 4 — Economics

**Question:** do `ENERGY_ECONOMICS` capital and decommission terms define an
actual cash obligation?

## Docs

- `lat.md/enterprise-economics.md` (Diversified enterprises / Energy lifecycle)
  — `ENERGY_ECONOMICS` holds per-acre capital and annual revenue; decommission
  is booked at 10% once, read once by NAV through `accounts_payable`, and
  discharged once at retirement.
- `lat.md/land-water.md#Farm utilities` — durable farm assets and their
  capital treatment.

## Source trace

- `ENERGY_ECONOMICS` — `src/farmbench/engine/diversified-enterprises.ts:99`:
  solar 900,000c/acre capital, 120,000c/acre annual revenue; wind 1,400,000c
  and 160,000c.
- `ENERGY_METER_PROFILES` — `:110`: solar 12 kW/acre × 0.8 PR; wind 6 kW/acre
  × 0.35 PR.
- `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`:121`),
  `ENERGY_GRID_EXPORT_SHARE = 0.5` (`:312`),
  `ENERGY_SETTLEMENT_DAYS = 365` (`:309`).
- `DIVERSIFIED_RESALE_SHARE = 0.6` (`:295`),
  `DIVERSIFIED_DECOMMISSION_SHARE = 0.1` (`:297`).
- `energyNavDeltaCentsPerAcre` (`:456`) and
  `diversifiedDecommissionLiabilityCents` (`:474`) price NAV.
- Capital is a real cash debit: `convertFieldToEnergy` (`:823`) posts
  `equipment` / `cash`. The liability is a real `accounts_payable` credit and
  is read into NAV by `scoring.ts` (`computeNav` payables fold).

## Runtime probe (`--seed 1`)

`probes/probe-energy-loop.seed1.out`:

- `energyEconomics.solar`: capital 900,000, annual revenue 120,000, `paybackYears:
  7.5`, `navDeltaCentsPerAcre: -330000`.
- `energyEconomics.wind`: capital 1,400,000, annual revenue 160,000,
  `paybackYears: 8.75`, `navDeltaCentsPerAcre: -540000`.
- Conversion booked the 90,000c decommission liability to
  `accounts_payable` (`conversion.accountsPayable: 90000`) and the 900,000c
  capital to `equipment`.
- Retirement discharged the 90,000c liability from cash
  (`retirement.decommissionCashPaidCents: 90000`, cash delta `+450000` after
  540,000 resale proceeds).

## Verdict

**Pass with a medium reporting finding (F-53-1).** Capital and decommission
are real cash/ledger obligations, not advisory numbers. The catalog payback is
reasonable in aggregate once the separate export leg is counted (seed-1 total
energy cash for 1 acre solar = 69,984 contracted + 69,992 exported = 139,976 →
~6.4-year payback vs the 7.5-year quote; seed 2 total = 119,784 → ~7.5 years).
The problem is that the headline settlement field reports only the contracted
half.

## What works

- Published constants are the single authority read by quote, conversion,
  NAV and settlement.
- `navDeltaCentsPerAcre` honestly reports a negative NAV delta at conversion
  (the asset is a multi-year lever, not this-year value).
- Decommission is booked and later discharged with balanced entries.

## What is broken/missing and fix

- **F-53-1 (medium):** the settlement response's `revenueCents` (69,984) omits
  the export leg (69,992) while the orientation quote is 120,000/acre. Fix the
  reporting in `diversification.ts:289` by adding `exportCreditCents` and
  `totalEnergyRevenueCents` (or surface the split in observation).
- **F-53-5 (low):** decommission is discharged only on explicit
  `retire_enterprise`; there is no scheduled end-of-life trigger.

