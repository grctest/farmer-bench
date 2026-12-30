# Stage 7 — Cost posting: wages and owner labour

**Status: Partially functional** (source-verified only).

Hired-cutter wages post through the real payroll path exactly once per cut; the
owner-labour cost is hard-coded to zero, and a second, parallel crew charge can
be booked by `manage_harvest`.

## Evidence matrix

| Requirement | Symbol | Current behaviour | Evidence |
|---|---|---|---|
| Accrued per-cut wage | `src/farmbench/engine/labor.ts#postFlowerCutLabour` | `updateWorkerDay` adds `payAccruedCents`; posting `payCents` persisted on `flowerCutLabour`. | source-verified |
| Withholding reconciliation | `assertWithholdingReconciled` | called from `delegation.ts:461`; reconciles escrow. | source-verified |
| Night wage settlement | `settleWorkerPay` | Night only; `amountCents` added to `wagesPayableCents`, `payAccruedCents` cleared. | source-verified |
| Payroll payment | `pay_payroll` (`tools/registry/labor-payroll.ts`) | single `postLedgerEntry` (debit `labor`, credit `cash`) plus workers-comp premium leg. | source-verified |
| Late-payroll penalty | `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | called from `finance-system.ts:161`. | source-verified |
| Owner labour cost | `src/farmbench/engine/labor.ts#ownerLaborCostCents` | `OWNER_LABOR_COST_CENTS_PER_HOUR = 0`; returns 0. `ownerWorkOutcome` also returns 0. `labor-system.ts:737` writes `lastSettledPayCents = 0`. | source-verified |
| Wage reaches net margin | `scoreFarmRun` via ledger `labor` account | yes (wages debit is a real expense). | source-verified |
| Wave bill posted once per cut | posting key `${crop}:${year}:${cut}:${fieldId}` | `postFlowerCutLabour` returns the existing posting on replay; `flowerEnterpriseBudget` sums postings. | source-verified |

## Trace

- `postFlowerCutLabour` writes a `FlowerCutLabourPosting` keyed by
  `flowerCutPostingKey(cropId, yearIndex, cut, scope=fieldId)` and adds the
  cut wage to `worker.payAccruedCents`. A second call with the same key returns
  the existing posting without re-accruing.
- Night `createLaborSystem`: `settleWorkerPay(next, failedPayCents)` moves
  `payAccruedCents` → `wagesPayableCents`; the accrued pay is zeroed on the
  settled worker. `pay_payroll` then posts one balanced ledger entry.
- **Owner labour is free.** `ownerLaborCostCents(hoursWorked)` returns `0` and
  `ownerWorkOutcome` returns `costCents: 0`. The owner has no `WorkerState`, so
  `postFlowerCutLabour` treats `W-owner` as `WORKER_NOT_EMPLOYED` (see Stage 10).
  There is no ledger cost for the owner's cut hours.
- **Second crew charge.** `manage_harvest` action `crew` →
  `bookCustomCrew` posts `contractor_expense` at
  `HAND_HARVEST_LABOUR.cut_flowers.costCentsPerAcre = 48,000c/ac`, in addition
  to the wage accrual from `postFlowerCutLabour`. It is required only to clear
  `handHarvestCrewCovers` at booking, but it is a second, independent cash cost
  for the same cut.

## Findings

- FCC-07 (Medium): owner labour is silently free (`ownerLaborCostCents` = 0);
  the current-implementation note claiming owner labour is costed at Night is
  not matched by source.
- FCC-11 (Medium): `bookCustomCrew` charges 48,000c/ac for a `cut_flowers` crew
  while `postFlowerCutLabour` also accrues the cut wages — a double crew cost.

## Fix (exact)

- Either price owner labour in `ownerLaborCostCents` from the published
  opportunity-wage band and post it once at Night in `labor-system.ts:737`
  (ledger `labor` debit, `owner_equity` or `cash` credit), or document
  explicitly that owner labour is unpriced; do not leave the note and source
  contradicting each other.
- In `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew`, when a cut is
  settled by an employed cutter's per-cut posting, do not double-charge: allow
  the crew gate to be satisfied by an employed `flower_cutter` roster, or
  reconcile the custom-crew cost against the per-cut posting.

## Regression scenarios

- **Positive:** a cut with a hired cutter posts one wage liability; `pay_payroll`
  debits `labor` once; net margin decreases by `payCents`.
- **Negative:** replaying `postFlowerCutLabour` for the same key adds zero wages.
