# Gate 9 - Settled and durable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Mutations that settle: repair tools, `service_automation`, `settle_energy_contracts`, `settle_biogas_revenue`, `settle_power_export`, `retire_enterprise`, `refuel_generator`, `recalibrate_sensor`; reads: `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`. |
| Registration/availability predicate | Phase-gated mutations; every posting goes through `ledger.ts#postLedgerEntry` (balanced, monotonic `POST-` id) or a once-keyed wrapper. |
| Handler | `structures.ts`, `operations.ts`, `diversification.ts`, `infrastructure.ts`, `machinery-repair.ts`. |
| Engine mutation | Repair posts `repairs`/`cash`; automation maintenance `utilities`/`cash`; energy settlement `cash`/`other_income`; decommission booking `losses`/`accounts_payable`; discharge `accounts_payable`/`cash`; power export `cash`/`other_income`. |
| Scheduler/Night caller | `runNightAutomations` (annual maintenance, labour upkeep, power burn); finance Night (`structuresWearNight`, obligations); energy settlement is agent-invoked at day 365. |
| Persisted state | Ledger journal, `finance.cashCents` (read back from the ledger), year stamps (`lastMaintenanceYearIndex`, `lastSettledYearIndex`, `lastExportSequence`), once keys in the journal. |
| Observation/alert | `get_nav_breakdown` reconciles buckets; `get_balance_sheet`/`get_cash_flow_statement` derive from the same postings. |
| Recovery action | `retire_energy`/`retire_enterprise` discharges the payable; repair is once per episode. |
| Buyer/disposal gate | Lien guard on pledged assets; forced-liquidation basis applies to structures (0.5) and automation (0.6). |
| Ledger/NAV settlement | Exactly-once by once key for energy (`energy-settlement:`), biogas (`biogas-settlement:`), decommission booking/discharge, dryer batches, burst repairs, power export. NAV re-reads the journal-backed balances. |
| Exact source symbol | `diversified-enterprises.ts#energySettlementOnceKey`, `#decommissionBookingOnceKey`/`#decommissionDischargeOnceKey` (via retirement); `automation-assets.ts#chargeAutomationAnnualMaintenance`; `power-system.ts#powerExportSettlementOnceKey`; `water-rights.ts#clearBurstFromField`; `automation.ts#chargeAutomationLabourNight`. |
| Evidence class | source-verified |

## Durable once-only behaviour

- **Energy:** one ledger once key per site-year; a replay returns `ALREADY_SETTLED`. Export kWh is credited to a separate meter and cashed once by sequence, so the same kWh cannot be paid twice.
- **Decommission:** booked once at conversion/build, read once by NAV as the pooled payable, discharged once per asset at retirement with `INSUFFICIENT_FUNDS` when cash plus proceeds cannot cover it.
- **Digester:** one digester allowed, capital once-keyed, biogas once per year.
- **Automation annual maintenance:** per-asset `lastMaintenanceYearIndex` stamp on day 1.
- **Dryer batches / burst repairs:** batch-derived and repair-marker once keys.
- **NAV:** `computeDetailedNav` and `reconcileNavBreakdown` keep parts summing to the whole; audit buckets (`infrastructureAssetNavCents`) are already inside `structures`.
- **Residual hazard (Low, F-14-14):** `chargeAutomationLabourNight` posts a daily `custom_work`/`cash` entry with no once key or day stamp. The engine ticks each Night once and phases are committed, so this is not double-posted in normal runs, but a re-executed Night from a restored snapshot would post it again.

## Verdict

**PASS.** Repairs, maintenance, energy/liability entries and NAV reconcile once and survive replay/year rollover (source-verified), with the Low replay hazard recorded as F-14-14 and no 730-day run executed.
