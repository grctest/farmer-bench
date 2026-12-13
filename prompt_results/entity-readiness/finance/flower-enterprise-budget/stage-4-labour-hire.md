# Stage 4 - Per-cut labour and cutter hire

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Labour

- A flower cut books crew hours through `postFlowerCutLabour`
  (`engine/labor.ts`): it requires an employed worker, cut-gloves PPE, a published cut rate,
  and the operator daily shift cap; it updates the worker day (`updateWorkerDay`) and
  records accrual (`payAccruedCents`) as a persisted `flowerCutLabour` posting keyed
  `crop:year:cut[:scope]` (idempotent per cut/scope).
- Direct (non-worker) cuts post `labor`/`cash` in `crop-completion.ts` / `crop-zone-commit.ts`
  with the memo `Flower cut labour (<order>) <crop>`.
- Payroll later settles accrued wages (`settleWorkerPay` clears the accrual;
  `registry/labor-payroll.ts` posts the wage ledger line).
- `ownerLaborCostCents` prices owner labour in the labour engine.

The enterprise budget counts accrued cut pay plus the direct cut-ledger debits
(`flowerEnterpriseBudget` labour line), and both carry provenance (posting keys / ledger ids).

## Hire

`leaseMachineCostCents` (`equipment-acquisition.ts`) and `buyMachine` amortisation exist generically, but no flower cut or the enterprise budget attributes machine-hire cost. The budget has no `hire` line. That omission is part of FBE-07 (High): a flower cutter machine leased for the enterprise never appears in its margin.

A cut that consumes no labour is not silently free: it either posts direct labour or is refused by the shift cap/PPE gates.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Per-cut labour is persisted and idempotent | `labor.ts#postFlowerCutLabour` | source-verified |
| Shift cap and PPE gates | same function | source-verified |
| Payroll settles the accrual | `settleWorkerPay`; `registry/labor-payroll.ts` | source-verified |
| Hire is not attributed | no hire line in `flowerEnterpriseBudget` | source-verified |

## Verdict

Partially functional: labour is live and ledger-bound; cutter hire is not part of the enterprise margin.
