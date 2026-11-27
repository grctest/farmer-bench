# Stage 04 — Per-cut labour and cutter hire

**Verdict: Partial — generic labour/hire live; flower cutter per-cut cost not aggregated.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Each cut books crew hours and wages | `engine/labor-system.ts#dailyLaborCycle` (CA `machinery-labor.md#Labor`), `engine/labor.ts#settleWorkerPay`, `#updateWorkerDay`, `#ownerLaborCostCents` | Work orders consume hours and accrue pay; no flower-cut-specific labour posting or enterprise accumulation | S/CA |
| Machine hire | `engine/equipment-acquisition.ts#leaseMachineCostCents` | Live generic hire pricing; `flower-cutter` equipment exists as catalog row (CA `equipment/flower-cutter` audit) but no per-cut hire charge tied to a flower lot | S/CA |
| Owner labour priced | `labor.ts#ownerLaborCostCents` | Published helper; no per-cut flower use |

## Complete trace

- **Tools / actions**: `hire_worker`, `payroll`, `start_work_order` for harvest cuts, `lease_machine`/`hire_contractor`.
- **Handler / engine mutation**: work-order completion at `engine/crop-completion.ts` settles the cut into graded bunches; labour pay posts at payroll/Night.
- **Scheduler / Night caller**: `labor-system.ts#createLaborSystem` daily pass; `finance/payroll-night.ts#payrollPenaltyNight`.
- **Persisted state / invariants**: `state.labour` workers, `state.workOrders`; `assertWithholdingReconciled` ties pay to ledger.
- **Observation / alert**: `get_work_orders`, crew readiness alerts.
- **Ledger / NAV**: payroll posts to `wages`/`cash`; no flower margin ledger.
- **Finding FBE-04 (Medium)**: add a per-cut cost accumulator on `FlowerCuttingState` (keyed by `cropId:year:cut`) written by `engine/crop-completion.ts` harvest completion, reading hours/hire from the bound work order, so the enterprise result can subtract real per-cut costs.
- **Evidence class**: S/CA; no runtime probe.
