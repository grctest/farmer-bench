# Stage 3 — Field-to-energy

**Question:** can an agent convert a field to solar/wind, stop cropping it, record it as a NAV-bearing structure with decommission liability, and settle the annual contract exactly once? Intent: `lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises`, `lat.md/land-water.md#Land, leases, and water#Reconsidered land enterprises` (the `enterpriseUse` seam), `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes`, `lat.md/events-markets.md#Markets and risks#Contracts and futures`.

## What works now

- `convert_field_to_energy` is registered (`src/farmbench/tools/registry/diversification.ts:66-100`, phase `M/A/E`) and implemented at `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (`:352-479`). It validates technology/field, refuses a standing crop with `FIELD_HAS_CROP` + `enablingTool: 'terminate_crop'` (`:363-369`), refuses a duplicate conversion (`:370-372`), and checks cash (`:377-380`).
- On success it pays capital up front, writes `field.energyUse` (`:424-432`), adds a structure with 60% resale value (`:439-449`), and records the `EnergySite` (`:455-461`). **Energy fields stop cropping:** `createAgronomySystem` skips fields with `energyUse` or `enterpriseUse` (`src/farmbench/engine/agronomy.ts:440-441, 1025-1026`; `src/farmbench/engine/state/field-state.ts#energyUse` at `:173`).
- **DA-4 NAV portion FIXED:** the decommission liability is now a real ledger posting to `accounts_payable` with a `losses` debit (`diversified-enterprises.ts:396-412`), not just a stored number. `outstandingObligationsCents` now includes `accounts_payable` (`src/farmbench/engine/scoring.ts#outstandingObligationsCents`, `:580-617`), so the liability flows into both holding and forced-liquidation NAV via `collectRawSums` → `assembleNav` (`:159-221, 250-267`). Cash-injected seed-1 probe: obligations 900,000¢ → 4,500,000¢, `accounts_payable` balance 3,600,000¢, structure resale 21,600,000¢ added, forced-liquidation NAV haircut applied to that structure (0.5 factor, `FORCED_LIQUIDATION_HAIRCUTS.structures`, `:325-340`).
- **DA-4 disclosure FIXED:** the conversion result publishes `paybackYears`, `navDeltaCents`, `decommissionLiabilityCents` and `decommissionLiabilityTotalCents` (`diversified-enterprises.ts:463-477`), and `get_enterprise_status` publishes `energyEconomics` with the same figures (`diversification.ts:222-231`). Probe: solar 40-acre conversion returns `capitalCents: 36,000,000`, `annualRevenueCents: 4,800,000`, `paybackYears: 7.5`, `navDeltaCents: -13,200,000`.
- `settleEnergyContracts` pays each site at most once per year using `lastSettledYearIndex` (`diversified-enterprises.ts#settleEnergyContracts`, `:482-540`). Probe: first call `OK` 4,800,000¢, second call `ALREADY_SETTLED`.
- **DA-8 no-sites FIXED:** with no sites, settlement now returns `NO_ENERGY_SITES` with `enablingTool: 'convert_field_to_energy'` (`:490-497`), confirmed on a fresh seed-1 run.
- `retire_enterprise({enterpriseId:'energy'})` (`diversification.ts:239-357`) removes the structures and clears `energyUse`, giving the agent an exit.

## What is broken or missing now

- **DA-4 economics still open (by design/calibration):** 40 acres needs 36,000,000¢ against seed-1 cash of 10,000,000¢ → day-1 `INSUFFICIENT_FUNDS`. Even with cash, one-year `navDeltaCents` is −13,200,000¢ and payback is 7.5 years, so a rational 365-day agent declines. The tool now says so, but there is no lease/low-capital variant that makes energy playable in one season. This matches the brief's "profitability floors / fixed-cost calibration" residual.
- `energyPaybackYears` and `navDeltaCentsPerAcre` are computed but not surfaced as a `get_profit_levers` warning beyond the generic "capital and a field" `requires` string (`src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`).

## Exact fixes

- Add a `get_enterprise_status` / `get_profit_levers` field `affordableThisSeason: state.finance.cashCents >= capitalCents` plus `oneYearNavDeltaCents` so the agent can skip unaffordable/negative-delta conversions without a separate probe.
- If energy should be playable in one year, add a lease/PPAs variant with a modest up-front cost and a larger first-year settlement, or recalibrate `ENERGY_ECONOMICS` capital (`src/farmbench/engine/diversified-enterprises.ts:72-80`); this requires an economic-data decision, not a plumbing fix.
- No change needed for decommission NAV or the no-sites code — both are verified fixed.
