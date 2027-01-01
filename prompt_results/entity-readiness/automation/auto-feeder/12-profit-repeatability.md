# 12. Profit, invariants and repeatability

## Scope

Reconcile a 365-day `auto_feeder` year against its real effect, report
technical and economic results separately, and check invariants/repeatability.
No runtime run was executed; the arithmetic below is source-derived.

## Economic reconciliation (source-derived, 40-head minimum)

Assumptions: one `auto_feeder` linked to one 40-head herd; rule enabled and
powered every Night; 365 working Nights; continuous full-condition service
cycle; `DIRECT_LABOUR_CENTS_PER_HOUR = 1,800`; no generator needed (grid up).

| Line | Cents / year | Source |
|---|---:|---|
| Capital (one-off) | 2,500,000 | `AUTOMATION_ASSET_PROFILES.auto_feeder.capitalCents` |
| Annual maintenance (year boundary) | 180,000 | `chargeAutomationAnnualMaintenance` |
| Wear repairs (365 pts ÷ 100 × 180,000) | ~657,000 | `useAutomationAsset` + `automationRepairCostCents` |
| Still-required hands (0.5 h/day × 1,800 × 365) | 328,500 | `chargeAutomationLabourNight` |
| **Cash cost of ownership per year** | **~1,165,500** | sum of the four running lines |
| Labour capacity value (1.5 h/day × 1,800 × 365) | 985,500 | `automationLabourHoursForState` |
| Net capacity value after required hands | 657,000 | net = 1.0 h/day |
| **Operating result (value − cash)** | **~−508,500** | 657,000 − 1,165,500 |
| Capital payback | > 1 season | not reachable in 365 days at this value |

Additional notes:

- Feed (80 kg/night × 365 = 29,200 kg/yr) is a purchase/working-capital need,
  not a P&L cost on its own: the value moves into the herd feed reserve and is
  counted once in NAV.
- Power is free while the grid is up. A grid outage (annual probability 0.20,
  3 days in the event catalog) pauses the feeder unless a generator
  (`generator_auto_transfer`: 2,800,000¢ capital + 160,000¢/yr + fuel) is
  bought; for a 3 kW load the generator's 20 kW is sufficient.
- Even counting the full 1.5 h/day as cash-equivalent, the engine's wear repair
  (AF-M2) makes the asset cash-negative per year. The profile's advertised
  180,000¢/yr service figure understates the realised upkeep by ~3.6–3.7×.
- At the 40-head minimum the 2 kg/head/night ration (80 kg/night) is a
  supplement (~9% of a dairy herd's catalog daily need), so the feeder is not a
  full feeding replacement.

## Technical support

The full loop is present in source and wired end to end:

- TOOL_REGISTRY → `availableToolsForState` → `invokeTool` →
  `validateToolArgs` → `buy_automation` / `set_automation` /
  `service_automation` / `sell_automation` / `get_automation_status` /
  `get_power_status` / `report_grid_outage`.
- Engine mutation in `buyAutomationAsset`, `set_automation` state, and
  `runNightAutomations` → `executeAutomationAsset` → `applyAutomationEffect` →
  `autoFeed` → `useAutomationAsset`.
- Night caller: scheduler system at Night (`scheduler/index.ts`).
- Persistence: `extendedSystems.automationAssets` + `state.automation.rules`.
- Observation: `buildObservation` / `projectAutomationView` +
  `automationAssetConditionAlerts` + `lowGeneratorReserveAlert`.
- Settlement: `postLedgerEntry` and `computeNav`'s `automation` bucket.
- Invariants: `runTick` → `assertSummaryInvariants` each tick and full
  `assertStateInvariants` (→ `assertLeverageState`) on the Night-close hub.

## Invariants

`assertLeverageState` validates: asset count ≤ 20, known `kind`, finite
`conditionPct` in 0..100, safe integer install year/day within the clock, and
a non-future `lastMaintenanceYearIndex`. `assertStateInvariants` is called by
`runTick` and will reject an out-of-bounds automation collection.

Gap **AF-L5 (Low)**: it does not reject duplicate automation asset ids nor an
asset whose `linkedId` no longer resolves to a herd; `useAutomationAsset` /
`serviceAutomationAsset` resolve by `findIndex`, so a duplicate id would silently
target the first record.

## Repeatability / second season

`advancePhase` changes only the clock on the 365→1 rollover; `extendedSystems`
and `state.automation` are part of the state and persist. A second season
therefore sees the same `conditionPct`, `lastMaintenanceYearIndex`, installed
date and rule bindings, and the next Night charges year 2's annual maintenance
once. No field is cleared.

## Technical vs economic verdict

- **Technical support: functional in source** (no Critical blocker; AF-M1 and
  AF-M2 are economic/modeling defects; AF-L1..AF-L5 are Low).
- **Economic viability: not viable in one 365-day season** at the 40-head
  minimum under current pricing; the engine's effective annual upkeep
  (~828–837k) plus cash hands exceeds the labour saving, and capital cannot be
  recovered within the horizon.

## Validation status

- Evidence class: `source-verified` (arithmetic derived from constants)
- Runtime probe: not performed (no fixed-seed 365-day run)
- Stage verdict: technical functional; economic not viable

**Post-remediation (2026-12-30):** AF-M1/AF-M2 implemented. With the wear rate
aligned to 100/365 per working Night, a continuously working feeder's modeled
annual upkeep is 180,000¢ annual maintenance + ~180,000¢ wear repairs +
328,500¢ required hands = ~688,500¢, versus ~657,000¢ of model-priced labour
saving at the 40-head minimum; it remains economically non-viable in one
365-day season and the 2,500,000¢ capital is not recovered. The labour credit
is now earned only by serviced, enabled-rule-bound assets.
