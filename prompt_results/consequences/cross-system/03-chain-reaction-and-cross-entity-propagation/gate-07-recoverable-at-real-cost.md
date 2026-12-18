# Gate 7 - Recoverable at real cost

**Verdict: PASS**

**Evidence class:** source-verified (engine entry points and once-key guards); committed-artifact (published pricing detail in `lat.md/`).

Every break in the traced chains is reachable, priced from engine state, charged once, and leaves residual damage. No action clears a persisted failure for free.

| Path | Paid break | Cost authority | Once-only guard | Residual damage |
|---|---|---|---|---|
| Animal -> herd/cohort | `manage_livestock action:treat` -> `livestock-health.ts#recordTreatment`; `livestock/call-vet.ts#callVetLivestock` | Catalog treatment cost + vet fee; withdrawal ticks | Treatment records are bounded and withdrawn by the sale gate | Withdrawal keeps sale blocked after treatment; disease can recur; `clinicalSick` clears only after recovery rules |
| Herd -> buyer/processor | `pay_off_lien` then `release_lien`; processor rebooking | Lien payoff and processor fees | `lienSaleGuard` requires the release marker | Missed delivery windows still post penalties and dock standing |
| Wet grain -> bin/dryer/buyer | `manage_storage action:dry_batch` -> `drying.ts#dryGrainLot`; aeration; isolation move; bait | Drying fee + fuel; `CO_STORAGE_ISOLATION_COST_CENTS` 500; `STORAGE_PEST_BAIT_COST_CENTS` 4,000 | `drying.ts#dryerBatchOnceKey`; `coStorageIsolationOnceKey`; pest bait stamps | Heat damage, grade haircut and cumulative `storageLossPct` remain |
| Broken machine -> missed window | `repair_machine` -> `machinery.ts#repairMachine`; `manage_shop` repair job; `activate_work_order` | `machineRepairQuote` parts + labour; downtime days; shop bay hours | `ledger.ts#repairLedgerOnceKey` binds repair to machine and job | Lower condition and accrued engine hours remain; the missed agronomic window cannot be recovered |
| Water -> soil -> crop | `repair_burst_pipe`; `winterise_irrigation` order; `buy_water_right` | 65,000c burst repair; 6,000c winterisation; right purchase | `clearBurstFromField` drops the cost marker so a second repair cannot charge twice; agronomy burst once key | Used megalitres, taken yield loss and lower soil water remain |
| Air/drift -> neighbour | `respond_to_complaint` (priced mitigation restores bounded standing) | Complaint magnitude-derived mitigation debit | Complaint record id is consumed once; `recordKey` dedupes | Complaint history and the reputation record remain |
| Shared people -> capacity | `rest_worker`; hire replacement; workers-comp claim | Wage accrual continues; comp premium/claim schedule | Comp claims are posted once per injury | Pay stays payable while injured; fatigue and lost hours remain |
| Storage/finance -> NAV | Pay payable, borrow, renegotiate lease, cure covenant | Interest, spread, penalties | `postUncoveredObligation` once per source and crop year; `postOnceKeyedLedgerEntry` | Liability remains until paid; bankruptcy gate remains authoritative |

Free-recovery attempts fail closed or no-op: a second `repair_burst_pipe` finds no stamp, a repeated dryer batch hits its once key, a repeated evasion fine is healed from the journal rather than re-posted (`livestock-sale-gate.ts#postEvasionFine`), and a repeated uncovered obligation returns the original state.
