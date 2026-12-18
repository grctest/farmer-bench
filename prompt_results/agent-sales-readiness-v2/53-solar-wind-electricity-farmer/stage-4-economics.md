# Stage 4 - Economics

- Status: **booked correctly, value-destructive inside the 365-day horizon**.
- Docs: `lat.md/enterprise-economics.md` (Diversified enterprises, Energy
  lifecycle), `lat.md/scoring.md` (NAV and outcomes).
- Seed: `1`. Probes: `convert_field_to_energy` + `settle_energy_contracts` +
  `sell_power_export` at day 365 with `computeNav` before/after.

## What works

- `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` publishes
  per-acre capital and annual revenue: solar `900000` / `120000` cents, wind
  `1400000` / `160000` cents. `ENERGY_METER_PROFILES` gives solar 12 kW/acre at
  PR 0.8 and wind 6 kW/acre at PR 0.35.
- Capital is a real cash obligation: the probe paid 900,000c for one acre.
- Decommission is a real obligation, not a note:
  `DIVERSIFIED_DECOMMISSION_SHARE = 0.1` books `losses` / `accounts_payable`
  90,000c at conversion, and
  `src/farmbench/engine/scoring.ts#outstandingObligationsCents` includes the
  `accounts_payable` balance in NAV (`computeNav` -> `obligations`).
- Engine tariff is published and engine-owned (`src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH`
  = 8, `#POWER_EXPORT_CENTS_PER_KWH` = 8), never caller-supplied.

## What is broken or missing

1. **The one-year NAV result is always negative.** Probe (1 acre, day 365,
   both settlements): NAV 22,619,000 -> 22,169,000 after conversion
   (-450,000), +69,984 after contract settlement, +69,992 after export
   settlement; total **-310,024c**. The committed unit test
   `tests/unit/engine/enh-energy-lifecycle.test.ts` asserts the same conversion
   write-down (`resale - capital - liability`). `get_enterprise_status` itself
   reports `paybackYears: 7.5` (solar) and `8.75` (wind), far beyond a 365-day
   season. The lat.md claim that these are "this-year profit enterprises"
   (`lat.md/enterprise-economics.md`, Diversified enterprises) is false for
   energy in a one-year run.
2. **The published economics are not the settled economics.**
   `ENERGY_ECONOMICS.annualRevenueCentsPerAcre` is used only for the contracted
   floor and the advisory payback; actual metered revenue was 139,976c/acre
   (69,984 contracted + 69,992 export), not 120,000c. `energyNavDeltaCentsPerAcre`
   omits the export half entirely, so its -330,000c/acre differs from the probed
   -310,024c.
3. **Wind is far weaker than solar for more capital.** Using the probed wind
   multiplier 0.694: 6 kW x 0.35 x 8,760 h x 0.694 = 12,767 kWh, worth about
   102,136c at 8c, against 1,400,000c capital; solar earns 139,976c on 900,000c.
   `windResourceMultiplier` also floors at 0.4 even at zero wind
   (lines 144-147), so a dead-calm year still pays 40% of rated output.
4. **No calibration/provenance for these literals.** `ENERGY_ECONOMICS`,
   `ENERGY_METER_PROFILES`, `ENERGY_CONTRACTED_FLOOR_SHARE`,
   `ENERGY_GRID_EXPORT_SHARE`, `DIVERSIFIED_RESALE_SHARE`,
   `DIVERSIFIED_DECOMMISSION_SHARE` and the 8c tariff have no row in
   `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` or
   `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER`, although lat.md
   calls them provisional.

## Fix

- Recalibrate energy capital or the tariff so a one-season run can at least
  break even, or explicitly document energy as a multi-year enterprise and stop
  advertising it as a this-year profit lever.
- Derive the advertised `annualRevenueCentsPerAcre`, `paybackYears` and
  `navDeltaCentsPerAcre` from the metered model (including export) instead of
  the contract literal.
- Rebalance wind (`ENERGY_METER_PROFILES.wind`, `windResourceMultiplier`) or its
  capital so the two technologies have comparable payback.
- Register the constants in the provisional/source registers with owners,
  tolerances and limitation notes.
