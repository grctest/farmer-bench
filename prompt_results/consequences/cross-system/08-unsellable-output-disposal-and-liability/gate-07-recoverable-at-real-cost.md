# Gate 7 — Recoverable at real cost

Evidence class: **source-verified** (source-derived; no runtime probe run).

## Verdict

**Pass.** Every refusal names a reachable recovery action that is charged once, and no recovery converts unsound output into premium value.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / action | `manage_predation action=dispose`; `sample_lot`; `run_residue_test`; `dispose_contaminated_eggs`; `dispose_expired_finished_good`; `contain_spill`; `collect_waste`; `donate` (refused); `disposeRefusedLot` behind `market-channels.ts` / `value-added-processing.ts` |
| Engine mutation | `chooseDisposalMethod` posts `veterinary` and records a dispose care task; `disposeRefusedLot` / `disposeContaminatedEggs` post `losses`/`cash`; `runResidueTest` posts `professional_fees` and a `fines` post on failure |
| Scheduler / Night caller | Spill accrual stops once `containedAt` is stamped; disposal compounding stops once a dispose care task exists |
| Persisted state | `herd.predation.disposalMethod`, `herd.care.recentTasks` (dispose), `inventory` filtered, `residueTestResult`, `programsState.applications` once markers |
| Observation / alert | The refusal itself names `enablingTool` (`dispose_contaminated_eggs`, `sample_lot`, `get_food_safety_status`, `manage_predation action:dispose`) |
| Recovery action | See below |
| Buyer / disposal gate | A refused lot cannot re-enter sale: the gate reads the persisted grade/hold until (`sample_lot` writes identity evidence, not a grade rebrand) |
| Ledger / NAV settlement | `postLedgerEntry` / `postOnceKeyedLedgerEntry`; `computeNav` haircut stays while the lot is held |
| Exact symbol | `predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS`; `food-safety.ts#disposeRefusedLot`, `#disposeContaminatedEggs`, `#lotDisposalCostCents`; `food-safety-residue-lab.ts#runResidueTest`; `waste-system.ts#chargeWasteDuty` |

## Recovery costs (source-verified)

| Recovery | Cost | Bounded? |
|---|---|---|
| Render carcass | 1,800c per herd disposal (flat, `chooseDisposalMethod`) | Yes, one charge then `recordDisposalCareTask` |
| Compost carcass | 400c | Yes |
| Bury carcass | 600c | Yes |
| Dispose refused lot | `max(2500, min(50000, round(quantity * 5)))` | Yes, floor/cap, once-keyed by lot id |
| Dispose contaminated eggs | 2,500c | Yes, once-keyed by lot id (`contaminated-egg-disposal:<id>`) |
| Residue screen | 1,500c (`RESIDUE_TEST_FEE_CENTS`) + 30,000c fine on failure (`RESIDUE_TEST_FINE_CENTS`) | Once per lot; one retest allowed (`residueTestRetests < 1`) |
| Spill cleanup | `wasteDutyCostCents('spill_cleanup')` = 45,000c; `contain_spill` also allows `chemical_disposal` 12,000c / `used_oil` 2,500c / etc. | Once per spill (`containedAt` blocks replay) |
| Collection | `container_return` 4,000c (default duty) | Same-day replay returns `alreadyCollected` and 0c |
| Unsafe forage disposal | `chemical_disposal` 12,000c | Once per lot per crop year (`unsafeForageDisposalStampId`) |
| Dead-stock deadline | `deadStockCompliance`; compounding from 1,500c growing 1.5×/day capped at 30,000c | Yes |

## Anti-mint proofs

- A refused lot's payable is forced to 0 (`refusedLotDisposal().payableCents = 0`); the only exit is `disposeRefusedLot` at a losses debit.
- `lotGradeHoldQuarantineBlock` returns `UNSOUND_LOT` for an unsound grade and names `sample_lot`; `sample_lot` does not change grade, and any `refusalReason` persists until the lot is disposed.
- `runResidueTest` refuses a `productId` that is not residue-tested and ignores caller-provided price/grade/passed flags; the second failure leaves disposal as the only exit (`retestCount < 1`).
- Dead-stock disposal moves no value to cash or inventory; it only records a `veterinary` expense.

## Gate outcome

**Pass** — recovery is reachable, bounded, once-keyed and does not mint value.

