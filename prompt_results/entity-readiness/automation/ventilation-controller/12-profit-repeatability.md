# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** - evidence class **source-verified arithmetic** for the cost lines, **not runtime-probed** for any season outcome.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | All cost and effect lines come from registered tools and the Night pass. |
| Reachable | PASS | The opening farm qualifies (60 head, 10,000,000c cash). |
| Executed | PASS | Buy -> rule -> Night effect -> wear -> service -> power are all wired (stages 2-7). |
| Effective | PASS | Health, condition and cash variables change. |
| Observable and recoverable | PASS | Status, observation and alerts disclose the state. |
| Settled and durable | PASS | Ledger and asset state survive the tick; the invariant hub runs at Night close. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed 365-day run was executed; the arithmetic below is not a season result. |

## Trace

| Link | Exact source |
|---|---|
| Public tools | `buy_automation`, `set_automation`, `service_automation`, `sell_automation`, `get_automation_status`, `report_grid_outage`, `get_power_status` |
| Night caller | `scheduler/index.ts#createSchedulerSystem` -> `automation.ts#runNightAutomations` |
| Ledger writers | `automation-assets.ts#buyAutomationAsset`, `#serviceAutomationAsset`, `#sellAutomationAsset`; `automation.ts#chargeAutomationAnnualMaintenance`, `#chargeAutomationLabourNight`; `power-system.ts#advancePowerNight` |
| NAV | `scoring.ts#automationCapitalCents` -> `automationAssets` bucket; `scoreFarmRun` dual basis; `terminalSettlementPayout` equipment recovery tier |
| Invariants | `invariants.ts#assertStateInvariants` -> `assertLeverageState`, `assertAdvancedSystemsState`, optional `assertPowerAvailabilityParity` |
| Persisted state | `automationAssets`, `automation.rules`, `power`, `lastAutomationNight`, `livestock[].healthPct`, `ledger`, `finance.cashCents` |
| Evidence class | source-verified arithmetic; no runtime outcome |

## Cost/benefit reconciliation (source-derived arithmetic, one controller)

| Line | Value | Source |
|---|---|---|
| Capital | 1,800,000c, NAV-neutral at purchase (cash -1.8M, automation bucket +1.8M) | `automation-profiles.ts`, `scoring.ts#automationCapitalCents` |
| Annual maintenance | 120,000c, posted only on day 1 of a year | `automation-assets.ts#chargeAutomationAnnualMaintenance` |
| Repair | `1,200c` per condition point; 120,000c from 0 to 100 | `automation-profiles.ts#automationRepairCostCents` |
| Still-required hands | 0.25 h/day x 1,800c/h = **450c/Night** = 164,250c per 365 nights | `automation.ts#chargeAutomationLabourNight`, `direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR` |
| Freed capacity | 0.75 - 0.25 = 0.5 h/day = 182.5 h/yr; at the same 1,800c/h a **capacity** proxy of 328,500c/yr, not cash | `automation-assets.ts#automationLabourHoursForState`, `scheduler/capacity.ts#overheadReserveHoursForState` |
| Power | 4 kW; 0c on grid; ~1 L per carried outage night (~135c/L delivered) while a 20 kW generator carries an outage | `power-system.ts#powerAvailable`, `#advancePowerNight`, `fuel-pricing.ts#fuelDeliveryCostCents` |
| Wear | 1 condition point per executed frost Night. At 60-90 nights: either 72,000-108,000c of repair cash (1,200c/point) to keep it at 100, or a 1.08M-1.62M NAV decline if left unserviced (18,000c/point) | `automation-assets.ts#useAutomationAsset`, `automation-profiles.ts#automationRepairCostCents`, `scoring.ts#automationCapitalCents` |
| Health effect | +0.5 health per qualifying frost Night; NAV via health ratio = 0.5% of the opening herd value. On the 48,000c opening layer herd at full head/condition that is **240c per frost Night**, about 14,400-21,600c for 60-90 qualifying frost nights. Break-even against one 1,200c wear point is an opening herd value of 240,000c; a 40-head dairy or beef herd is far above that, the opening layer flock far below | `automation-effects.ts#autoVentilation`, `zone-observability.ts#livestockNavValueCents` |

One-year holding-NAV sketch (maintenance charged only for a day-1 purchase; serviced at year end; no outage):

- With day-1 maintenance and 60-90 repair points: `-164,250 - 120,000 - 72,000..108,000 + 14,400..21,600` = **about -334,000 to -378,000c**, before any value of the freed capacity.
- Without maintenance (purchase after day 1): `-164,250 - 72,000..108,000 + 14,400..21,600` = **about -214,000 to -258,000c**, before capacity value.
- The freed capacity is worth at most `~328,500c/yr` if every freed hour converts to margin at the direct-labour rate; it is worth nothing if the farm is not capacity-bound.
- Per executed Night the controller must earn more than the 1,200c repair point it consumes (or the 18,000c NAV it loses unserviced). At 0.5% of herd value per Night, the break-even opening herd value is 240,000c for the repair path.

So the controller is not economically established: it is a net NAV cost unless the capacity gain is genuinely binding, and the quoted 120,000c/yr maintenance is not pro-rated across a season (F-VC-06). This is arithmetic on published constants, not a profit claim about any seed.

## Technical support vs economic viability

- **Technical support:** the controller's full operational loop (buy, scale gate, bind, execute under power, mutate herd health, wear, service, observe, resell, persist) is implemented in current source. No Critical defect was found. One High defect exists in the adjacent `report_grid_outage` argument surface (F-VC-01), and the Medium/Low items in `findings-and-fixes.md` limit agent ergonomics and accounting fidelity.
- **Economic viability:** **not established** (see the sketch). Neither generic reference profitability nor one seed would settle it; a fixed-seed season with the controller actually bound and capacity utilization measured is required.

## Invariants and repeatability

- `runTick` calls `assertStateInvariants` at Night close through `facade.ts#endPhase` (default cadence) and the hub runs `assertLeverageState` (asset cap, kind, condition 0..100) and `assertAdvancedSystemsState` (rule ids/kinds/bounds). The opt-in `assertPowerAvailabilityParity` runs only with the availability bucket flag.
- Gaps in the hub: it does not assert unique automation asset ids, `lastMaintenanceYearIndex` sanity, or the shape of `lastAutomationNight`. `buyAutomationAsset` mints unique ids from the sequence high-water, so this is a defence-in-depth gap rather than a live corruption (Low, recorded here rather than ranked).
- **Second season:** source reasoning says condition, service-due state and rules persist across `advancePhase`'s year roll because nothing resets them (the only day-1 automation code stamps maintenance). A 730-day fixed-seed run would be needed to prove it; none was executed.

## Findings

- F-VC-06 (Medium): annual maintenance timing is not pro-rated within a season.
- The invariant-hub gaps are recorded here as unranked notes.

Back to the [pack index](README.md).
