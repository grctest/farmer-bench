# Stage 7 - Settlement and profit

Obligations must settle once on the fixed Night order, and a season's expansion must reconcile to cash, debt, receivables, asset value and NAV, with bankruptcy/covenant paths and a repeat cycle.

## Trace

- **Exposed.** `get_finance_status`, `get_nav_breakdown`, `get_upcoming_obligations`, `project_cash_flow`, `get_lease_status`.
- **Reachable.** Obligations derive from persisted leases, term loans, tax bills, insurance, upkeep and MMP fees; no caller sets an amount.
- **Executed.** `createFinanceSystem` runs only at Night in a fixed order: complaints, financial lifecycles, structure wear, insurance billing, payroll penalties, insurance settlement, tax audit (moved after patronage on day 365), lease rent, patronage, theft, grants, inspection lottery, disposal compounding, CRP rental, machinery lease, property tax, upkeep reserve, status notices, interest accrual, settlement sweeps, then market/inventory/consultation and covenant/insolvency finalization.
- **Effective.** Each charge reads persisted state and posts to the ledger; `leaseRentNight` and `propertyTaxNight` use the same installments and bills the status tools quote; a shortfall posts an uncovered obligation without suppressing other installments.
- **Observable.** Status notices, covenant checks and insolvency recovery publish deadlines, codes and enabling tools.
- **Settled.** Cash, receivables and debt are re-derived from the posted ledger; NAV counts land, machinery, water rights, structures, automation, inventory, livestock and receivables once each, and the land-enterprise memo line is excluded from the total to prevent a double count.
- **Repeatable.** A second lease or acquisition cycle uses the same identity gates and once-keyed settlements.

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Scheduler/Night | Ledger/NAV | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Night order | - | `createFinanceSystem` | ordered systems | finance Night | - | [[src/farmbench/engine/finance-system.ts#createFinanceSystem]] | source-verified |
| Lease rent | - | `leaseRentNight` | obligations, cash | finance Night | ledger | [[src/farmbench/engine/finance/obligations-night.ts#leaseRentNight]] | source-verified |
| Property tax | - | `propertyTaxNight` | tax bill | finance Night | ledger | [[src/farmbench/engine/finance/obligations-night.ts#propertyTaxNight]] | source-verified |
| Machine lease | - | `machineryLeaseNight` | lease charge | finance Night | ledger | [[src/farmbench/engine/finance/obligations-night.ts#machineryLeaseNight]] | source-verified |
| Covenant | - | `covenantsNight` | breach marker | finance Night | - | [[src/farmbench/engine/finance/lending-night.ts#covenantsNight]] | source-verified |
| Settlement sweep | - | `settlementSweepsNight` | receivables/payables | finance Night | ledger | [[src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight]] | source-verified |
| NAV | `get_nav_breakdown` | `computeDetailedNav`/`scoreFarmRun` | - | - | both bases | [[src/farmbench/engine/scoring.ts#computeDetailedNav]], [[src/farmbench/engine/scoring.ts#scoreFarmRun]] | source-verified |
| Invariants | - | `assertStateInvariants` | validation | - | - | [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] | source-verified |

## Result

**Fully functional.** Obligations settle once in one fixed order and NAV has a single authority. Profitability was not measured; no 365-day fixed-seed run was executed.
