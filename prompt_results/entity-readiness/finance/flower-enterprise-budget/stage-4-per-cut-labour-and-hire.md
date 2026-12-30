# Stage 4 — Per-cut labour and cutter hire

## Scope

Verify each cut books crew hours and wages through
`dailyLaborCycle`/`updateWorkerDay`/`settleWorkerPay`/`ownerLaborCostCents`,
that cutter/machine hire (`leaseMachineCostCents` or amortised `buyMachine`)
reaches the enterprise ledger once per cut, and that the flower margin carries
these costs.

## Verdict

**Partially functional** (`source-verified`). Per-cut labour is live on both
whole-field and zoned harvests and reaches the flower budget; cutter hire /
machine cost reaches the ledger but is not attributed to the flower enterprise
budget (**FBE-07**). Runtime path not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Per-cut labour booker | `engine/labor.ts#postFlowerCutLabour`; key `cropId:year:cut[:field\|zone]` via `flowerCutPostingKey`; called from `crop-completion.ts:1502` and `crop-zone-commit.ts:944` | source-verified |
| Hours are source-derived | `flowerCutHoursForAcres`: 12 h/ac `cut_flowers`, 8 h/ac `sunflower_flowers`, clamped to 24 h; 0h/ac (unknown crop or 0 acres) returns 0 and the post is refused (`PREREQUISITE`) | source-verified |
| Crew gates | `postFlowerCutLabour` requires an employed worker, `cut_gloves` PPE (`flowerCutPPEStocked`), shift-cap headroom (`withinOperatorDailyShiftCap`); refusal codes `WORKER_NOT_EMPLOYED`, `PPE_REQUIRED`, `OPERATOR_EXHAUSTED`, `PREREQUISITE` with enabling tools | source-verified |
| Worker hours/wages | `updateWorkerDay` accrues `payAccruedCents`; `recordOperatorHoursWorked` shares the 1.5× daily shift cap; Night `settleWorkerPay` moves accrual to `wagesPayableCents`; `pay_payroll` posts the debit once | source-verified |
| Owner/crew fallback | `applyFlowerHarvestCompletion` owner fallback (no operator, employed crew, PPE stocked) posts `Flower cut labour (<order>) <crop>` (labor debit/cash credit) at `handHarvestLabour` acreage cost; otherwise refused with notice | source-verified |
| Cutter machine exists | `catalog/data/equipment.json` `flower_cutter` (T1 mower, harvest+cut_flowers scope, 19,000c/month lease, 850,000c purchase) | source-verified |
| Cutter hire path | `machinery.ts` `lease_machine` computes `leaseMachineCostCents(monthly, months)`; `buy_machine`/amortisation posts the purchase; harvest work order can bind a capable machine | source-verified |
| Cutter hire in enterprise margin | **No.** `flowerEnterpriseBudget` has no machinery/lease/fuel/wear cost line | source-verified (defect) |
| Flower budget carries labour | `flowerEnterpriseBudget` sums `flowerCutLabour.postings[].payCents` for the crop/year plus direct `Flower cut labour (...)` `labor` ledger debits; `costPerCutCents` divides by `cutCount` | source-verified |
| Hand-harvest crew gate | `scheduler/capacity.ts#HAND_HARVEST_LABOUR` defines flower crews (4 @ 12 h/ac; 3 @ 8 h/ac); `handHarvestCrewCovers` gates the harvest order (`QUEUED`, `HAND_HARVEST_CREW_REQUIRED`) | source-verified |

## Complete trace

- **Public tools / actions:** `harvest_field` / `create_harvest_work_order`
  (phase `M/A/E`), `activate_work_order`, `hire_worker`, `buy_ppe`,
  `pay_payroll` (order 49.9), `lease_machine` (order 68), `buy_machine` (order
  44), `manage_harvest`.
- **Schema / registration / availability:** harvest tools are registered in
  `registry-work-order-harvest.ts` / `registry/field-work.ts`; `lease_machine` in
  `tools/registry/machinery.ts`; `pay_payroll` in
  `tools/registry/labor-payroll.ts`. All are admitted by phase and state
  (`hasDomain` only where stated).
- **Handler:** `createHarvestWorkOrder` checks `flowerStandHarvestReady` and
  `handHarvestCrewCovers`, then books a work order; at completion
  `applyFlowerHarvestCompletion` calls `postFlowerCutLabour` (worker path) or
  falls back to the acreage cash labour entry; `settleWorkerPay` runs at Night.
- **Engine mutation:** worker `fatigue`, `payAccruedCents`, operator daily hours
  and `extendedSystems.flowerCutLabour.postings`; ledger `labor`/`cash` for the
  fallback; payroll `wagesPayableCents` → `pay_payroll` cash debit.
- **Scheduler / Night:** `dailyLaborCycle` (`labor-system.ts:165`) runs the Night
  wage settlement; `runScheduler` completes the harvest order; the harvest
  completion can re-queue the order with `COOLING_REQUIRED` before labour.
- **Persisted state / invariants:** `flowerCutLabour.postings` validated in
  `state/invariants-extra.ts` (unique key, crop, year, cut, worker, hours, pay);
  worker state validated by labor invariants; `assertWithholdingReconciled`
  guards the withheld-pay escrow.
- **Observation / alert:** harvest refusal notices (`WORKER_NOT_EMPLOYED`,
  `PPE_REQUIRED`, `OPERATOR_EXHAUSTED`, `COOLING_REQUIRED`) carry enabling
  tools; `get_observation` publishes work orders, pending orders and crew hints.
- **Ledger / NAV:** labour accrual eventually settles through `pay_payroll`; the
  fallback posts `labor`/`cash`; `flowerEnterpriseBudget.labourCents` reads both
  the posting seam and the fallback ledger line, with posting ids/keys as
  provenance.
- **Exact source symbols:** `engine/labor.ts#postFlowerCutLabour`,
  `#flowerCutHoursForAcres`, `#flowerCutPostingKey`, `#updateWorkerDay`,
  `#settleWorkerPay`, `#ownerLaborCostCents`, `#assertWithholdingReconciled`;
  `engine/labor-system.ts#dailyLaborCycle`; `engine/equipment-acquisition.ts#leaseMachineCostCents`;
  `engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR`, `#handHarvestCrewCovers`;
  `engine/crop-completion.ts#applyFlowerHarvestCompletion`;
  `engine/crop-zone-commit.ts` cut-labour call.

## Finding

- **FBE-07 (High):** cutter hire, lease, fuel and machinery wear are not part of
  the flower enterprise budget; the budget's `marginCents` omits them. Fix in
  `flower-enterprise.ts#flowerEnterpriseBudget` (attribute lease/machinery ledger
  lines to the crop/year, or publish an explicit `machineryCents` line).
