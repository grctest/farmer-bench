# Stage 12 — Economics, profit, invariants and repeatability

**Gate:** reconcile a fixed-seed 365-day season through logistics wages (1700–3000¢/hr), freight, fuel, payroll penalties and workers comp against grain delivered and settled; repeat a second season to prove skill/CDL/fuel/compliance state persist; report technical support and economic viability separately; do not infer driver profitability from the scripted reference or one seed; keep hired-haul economics separate from CONTRACTOR hauling.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Wage/freight/fuel/queue priced | band in `labour.json`; `updateWorkerDay` + `pay_payroll`; `freightCostCents` (`elevator.ts:101-...`); fuel via `dieselQuoteCentsPerL`; queue idle at sale | source-verified |
| Penalty/comp posted | `payrollPenaltyCents`, `workersCompPremiumCents`, Night `payrollPenaltyNight`; comp claims per injury | source-verified |
| Grain settles through ledger | `applyHaulWorkOrder` posts `storage`/`cash`; `settledLotPriceCents` prices lot; NAV from `computeNav`/`scoreFarmRun` | source-verified |
| Per-diem genuinely absent | zero `perDiem` symbols in `src/` | source-verified (absence) |
| Invariants/snapshots survive tick/year | `assertStateInvariants` (`invariants.ts:127`), `runTick` (`tick.ts:83`), `scoreFarmRun` (`scoring.ts:1291`), ledger cash = `finance.cashCents` | source-verified |
| State persists across seasons | `WorkerState` skill/certs/fatigue, `workerSeams` performance/fuel/queue state all live in `FarmState` and are snapshotted | source-verified |
| Contractor economics separate | `recorded_only` booking settles only locked cost + standing; grain moves only via delivery tools | source-verified |
| Fixed-seed 365-day run | not executed (operator-forbidden probe); runtime behavior not re-probed | not verified |
| Economic viability | not inferred from scripted reference or one seed | not verifiable |
| Weight gates distort economics | 56 lb/bu mis-weighs wheat/soy (~7%) and oats, changing freight loads, payload/GVW/axle acceptance and received-lot weight → **LOG-01** | source-verified |

## Complete trace

- **Public tool/action + schema:** `pay_payroll`, `hire_worker`, `haul_load`, `settle_elevator`, `sell_spot`, `get_nav_breakdown`, `get_cash_flow_statement`, `get_balance_sheet`.
- **Registration/availability:** finance/markets/logistics/labor domains.
- **Handler:** `postLedgerEntry`, `scoreFarmRun`, `computeNav`, `applyHaulWorkOrder`, `settleWorkerPay`.
- **Engine mutation:** cash, receivables, inventory, NAV buckets, worker state; all derive from posted ledger entries.
- **Scheduler/Night caller:** `runTick` phases; `createFinanceSystem` Night composer; `createLaborSystem` Night payroll/injury.
- **Persisted state & invariants:** ledger balanced, cash invariant, lot id uniqueness, seam bounds, snapshot digest.
- **Observation/alert:** `get_nav_breakdown`, payable wall, `get_insolvency_status`.
- **Ledger/NAV settlement:** double-entry postings once per key; scoring includes inventory/cash/receivables and liabilities.
- **Exact symbols:** `scoreFarmRun`, `computeNav`, `postLedgerEntry`, `runTick`, `assertStateInvariants`, `payrollPenaltyCents`, `workersCompPremiumCents`, `freightCostCents`.
- **Evidence class:** source-verified for mechanisms; not verified at runtime.

## Assessment

**Not verifiable** for a completed season and second-season economics (no probe). Technical support is source-verified: every priced term posts to one ledger, invariants guard each tick, and hired-driver state persists. Economic viability of hired logistics hauling is not claimed. LOG-01 distorts the weight-derived freight/gate economics and remains the highest-impact defect.
