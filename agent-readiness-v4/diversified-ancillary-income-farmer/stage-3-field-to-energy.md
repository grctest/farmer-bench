# Stage 3 — Field-to-energy

**Current state: mechanically works, economically still blocked (DA-4).**

`convert_field_to_energy` stops crop development through both `energyUse` and `enterpriseUse` (`src/farmbench/engine/agronomy.ts`), posts a NAV-bearing structure and a decommission liability to `accounts_payable` (`src/farmbench/engine/diversified-enterprises.ts:396-412`), and publishes payback/`navDeltaCents` (`:463-477`). `settle_energy_contracts` is once-per-year; no-sites settlement returns `NO_ENERGY_SITES` with an enabling tool (`:490-497`). A new metered-generation seam (`ENERGY_METER_PROFILES`, `energyKwhForDay`, `ENERGY_REVENUE_CENTS_PER_KWH`) prices actual kWh.

**Blocker.** `ENERGY_ECONOMICS` solar 900k¢/acre and wind 1.4m¢/acre capital (`:74-81`) is unaffordable on seed 1 and implies a ~7.5-year payback. The NAV/liability/codes portion of DA-4 is FIXED; only the economics remain open (external-data decision). Source-verified, runtime not re-probed.
