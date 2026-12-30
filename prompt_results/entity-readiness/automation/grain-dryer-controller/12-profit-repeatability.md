# Stage 12 — Profit, invariants and repeatability

**Verdict: partially verifiable — technical loop is repeatable; entity
profitability is not established from source.**

## Fixed-profile reconciliation (seed `farmbench`, 365-day year 0)

All figures are profile/source arithmetic (label **source-verified arithmetic**),
not runtime-probed.

| Line | Amount (¢/yr) | Source |
|---|---|---|
| Capital outlay (one-time) | 900,000 | `automation-profiles.ts` capitalCents |
| Annual maintenance | 70,000 | `automation-profiles.ts` annualMaintenanceCents; `chargeAutomationAnnualMaintenance` (prorated if installed mid-year) |
| Still-required labour billed nightly | 164,250 (0.25 h × 1,800 × 365) | `automation.ts#chargeAutomationLabourNight` (`DIRECT_LABOUR_CENTS_PER_HOUR` = 1,800 in `direct-channels.ts`) |
| Condition service if executed nightly | up to ~255,500 (3.65 × 70,000 at 0 %) | `automation-assets.ts#automationRepairCostCents` |
| Scheduler capacity benefit (net 0.25 h/day) | up to 164,250 (0.25 h × 1,800 × 365) | `automation-assets.ts#automationLabourHoursForState`; `scheduler/capacity.ts#overheadReserveHoursForState` |
| Grid power cost for 8 kW | 0 (not metered) | `power-system.ts` — only outage generator fuel is charged (`GDC-F7`) |
| Night drying fuel | metered per batch | `automation-effects.ts#autoGrainDrying`; `fuelDeliveryCostCents` |

## Reading

- **Priced labour benefit vs priced labour cost cancel.** The profile removes
  0.5 h/day and still requires 0.25 h/day, so the *net* effect returned to the
  scheduler is 0.25 h/day (capacity, not cash). The engine books the 0.25 h/day
  still-required as a cash labour charge. So the reduced capacity benefit and
  the cash labour charge are both 164,250¢/yr — they offset, leaving annual
  maintenance (−70,000) plus service and metered fuel.
- **The real value is not in the profile.** Any profitability must come from
  avoiding wet-grain spoilage/mycotoxin/downgrade and enabling sale at safe
  moisture — an effect the source does produce (stage 05/08) but which the asset
  profile does not price. Therefore entity profitability cannot be established
  from source arithmetic alone and is **not demonstrated**.
- **Fuel defect affects economics.** `GDC-F1` (stage 05) makes the Night path
  charge less fuel than the manual `dry_batch` authority for overflow lots,
  biasing entity profitability upward if the agent uses the controller on large
  lots.
- **Repeatability (second season).** Persisted state (`installedYearIndex`,
  `conditionPct`, `lastMaintenanceYearIndex`, `automation.rules[].assetId`)
  survives the year boundary; `assertLeverageState` validates it every full
  tick. On year 1, `chargeAutomationAnnualMaintenance` sees
  `lastMaintenanceYearIndex !== clock.yearIndex` and charges the full annual
  maintenance; a worn-out asset stays worn out until serviced; the rule binding
  stays live. No code path clears the asset or rule at the year roll.
- **Invariants.** `runTick` runs `assertSummaryInvariants` every tick and
  `assertStateInvariants` (including `assertLeverageState`) on the Night-close
  cadence, so the automation asset list, condition range, install dates,
  maintenance stamp and power record are checked after every relevant tick.
  `runNightAutomations` mutates state through copies; no in-place mutation.

## Limits

- No fixed-seed 365-day run was executed; a runtime probe would be required to
  claim terminal-state reachability or measured profit.
- The engine does not model avoided spoilage/downgrade as a cash value, so a
  seed-specific profitability conclusion cannot be derived from source.
