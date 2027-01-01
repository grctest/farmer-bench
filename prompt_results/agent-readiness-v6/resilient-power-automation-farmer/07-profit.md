# Stage 7 — Profit

Verdict: **Technical support fully functional (remediated 2026-12-31); economic result not established (no fixed-seed 365-day run or no-backup control executed)**

Technical support is separated from economics. The uptime loop is implemented
throughout; whether it returns more than it costs is a function of outage
frequency, crop value, and the scale of the operation, none of which a static
audit can establish.

## Evidence matrix

| Reconcile line | Source authority | Value / formula | Evidence |
|---|---|---|---|
| Generator capital | `AUTOMATION_ASSET_PROFILES.generator_auto_transfer.capitalCents` | 2,800,000c | source-verified |
| Generator annual service | same profile `annualMaintenanceCents` | 160,000c/yr (pro-rated in the install year by `chargeAutomationAnnualMaintenance`) | source-verified |
| Generator capacity / fuel | same profile | 20 kW; 200 L reserve; `generatorBurnForNight(20) = max(1, round(20*0.05*100)/100) = 1 L/night` | source-verified |
| Outage fuel cost | `advancePowerNight` → `fuelDeliveryCostCents(litres)` | 1 L · (120c/L + 15c/L) = 135c/night (no bulk tier below 500 L); a 30-night outage = 30 L = 4,050c; `MAX_OUTAGE_DAYS = 30` | source-verified |
| Controller capital / service | `irrigation_controller` profile | 1,200,000c; 90,000c/yr; 2 kW draw; needs pivot; ≥40 pivot acres | source-verified |
| Automation labour upkeep | `direct-labor` rate × `labourHoursStillRequiredPerDay` summed per asset | e.g. generator 0.1 h/day; controller 0.25 h/day, charged once per farm day (`chargeAutomationLabourNight`) | source-verified |
| Residual NAV after buying generator | `scoring.ts#automationCapitalCents` | holding: cash −2,800,000, automation +2,800,000 → net 0; forced: automation × 0.6 = 1,680,000 → −1,120,000 vs no-backup | source-verified |
| Protected yield (no-backup control) | `automation.ts#runNightAutomations` power gate | outage → `power_unavailable` / `IRRIGATION_POWER_UNAVAILABLE`, the rule does not create a water order; the exact yield loss is not computed here | source-verified |
| Avoided shrink | `automation.ts#applyAutomationEffect` (`grain_dryer_controller` with energy bill) | only if a dryer controller is also bought; not part of the generator/irrigation path | source-verified |
| Cash reconciliation | `finance.cashCents` = ledger `cash` balance; equipment debits are not cash | ledger entries recompute cash via `accountBalanceCents` | source-verified |

## Source-derived arithmetic

- Automation purchase: `equipment` debit 2,800,000c, `cash` credit 2,800,000c.
  Holding NAV change = 0; forced NAV change = −1,120,000c.
- One 30-night outage with the generator: 30 nights × 1 L = 30 L × 135c = 4,050c
  `utilities`/`cash`; the ``availabilityFactor`` outage write-down only applies under
  the opt-in bucket (`enablePowerAvailabilityBucket`).
- Running cost of the backup package over the horizon: 2,800,000c capital +
  160,000c/yr maintenance + ~73c/day labour (0.1h × `DIRECT_LABOUR_CENTS_PER_HOUR`)
  + 4,050c for a 30-night outage. The no-backup control pays none of that but loses
  the irrigation the rule would have proposed.
- An irrigation timer’s avoided loss must exceed the capital + maintenance + fuel to
  be rational for this persona: ~2.96M c of generator costs plus ~1.29M c for the
  controller (total ~4.25M c) against the value of the water that would otherwise
  be missed. Source does not quantify that yield delta for any seed.

**Conclusion**: technical support is verifiable from source; economic viability is
**not established**. Neither the generic reference profitability nor any prior
report establishes this persona's profitability, and no seed-1 or other fixed-seed
run was performed.

## Gates

| Gate | Result | Notes |
|---|---|---|
| Protect continuity without outages | Pass (source) | `powerAvailable` + rule gate skip irrigation when unpowered and report it |
| Survive a repeated outage | Pass (source) | `report_grid_outage` bound 1..30; fuel burns nightly; exhaustion notice names `refuel_generator` |
| Avoided-loss accounting | Partial | Automation/fuel costs post truthfully; the value of protected yield/shrink is not modelled in one place |
| No-backup control comparison | Not executed | Requires a fixed-seed runtime probe |
| Persona profitability | Not established | Requires runtime seeds, not source arithmetic |

## Supporting observations

- The backup package's capital is dominated by the generator (2.8M c) and the
  controller (1.2M c); the per-night fuel cost (135c) and maintenance (160k/yr) are
  small by comparison, so the economic question is whether the farm has a crop
  season where an outage lands during a moisture-critical window.
- `automationCapitalCents` includes the condition-scaled residual, so a run that
  buys backup and then sells it recovers `condition% × capital` (not a pure loss in
  the holding basis); forced liquidation is the 0.6 haircut.
- The 30-night outage cap means the modelled worst single outage consumes 30 L of a
  200 L reserve, leaving two further worst-case outages before fuel exhaustion.

## Post-remediation status (2026-12-31)

The technical gaps behind the capital/service/fuel reconciliation (F-01, F-05)
and automation persistence (F-02, F-06) are resolved and unit-tested. Economic
viability remains **not established** because no fixed-seed 365-day run with a
no-backup control was executed.
