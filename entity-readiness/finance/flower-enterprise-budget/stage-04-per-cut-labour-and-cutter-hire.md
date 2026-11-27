# Stage 4 — Per-cut labour and cutter hire

**Gate result:** Exposed ✓ (generic labour/hire) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (FBE-04).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/machinery-labor.md`, `lat.md/scheduler.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `dailyLaborCycle` caps hours, accrues fatigue/overtime pay | `engine/labor-system.ts#dailyLaborCycle:134-159` | source-verified | Executed ✓ (generic) |
| `settleWorkerPay`/`assertWithholdingReconciled` post wages once | `engine/labor.ts#settleWorkerPay:169`, `#assertWithholdingReconciled:221` | source-verified | Settled ✓ (generic) |
| `leaseMachineCostCents` prices hire; `SPECIALTY_FOR_OPERATION` binds operators | `equipment-acquisition.ts#leaseMachineCostCents:107-112`; `scheduler/index.ts:234-252` | source-verified | Effective ✓ (generic) |
| `ownerLaborCostCents` always returns 0 | `engine/labor.ts#ownerLaborCostCents:414-419` | source-verified | **Effective ✗** (FBE-04) |
| No `cut_flowers` operation → no flower cut books hours/hire | `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16-45` | source-verified | **Reachable ✗** (FBE-04) |
| No flower cutter machine | `catalog/data/equipment.json` (`forage_cutter` only) | source-verified | Exposed ✗ |
| Rejected work rolls back without cost posting | `runner/dispatcher.ts:832,1606` | source-verified | Recoverable ✓ (generic) |

## Full trace

- **Public tool / action + schema.** `harvest_field`, `activate_work_order`, `hire_contractor`, labour/payroll tools in `tools/registry/labor.ts`; no flower cut action. Schemas at `tools/input-schema-fallbacks.ts:881`.
- **Registration / availability predicate.** `registry.ts:714`; `maybeActivateCropWorkOrder` binds qualified operator/machine; no flower operation in `SPECIALTY_FOR_OPERATION:234`.
- **Handler.** `dailyLaborCycle:134`, `settleWorkerPay:169`, `leaseMachineCostCents:107` are live in the Night labour pass; no flower work order reaches them.
- **Engine mutation.** Generic labour/hire postings mutate worker pay/fatigue and ledger; no flower cut cost.
- **Scheduler / Night caller.** `scheduler/index.ts#runScheduler`; `labor-system.ts#runNightDomainPasses`; `tick.ts:26-43`.
- **Persisted state and invariants.** `worker.payAccruedCents`, ledger entries, withholding reconciliation (`labor.ts:221`); no flower entries.
- **Observation / alert.** `buildObservation:2280` has no per-cut labour cost readout.
- **Ledger / NAV settlement.** Generic wage/hire postings; no flower cut posting.
- **Exact symbols.** `labor-system.ts:134`; `labor.ts:169,221,414`; `equipment-acquisition.ts:107`; `scheduler/index.ts:234`; `work-orders.ts:16`; `dispatcher.ts:832,1606`.

## Defects

FBE-04 (High): no per-cut flower labour/hire and a hard-coded zero owner-labour cost that would overstate margin if wired naively.
