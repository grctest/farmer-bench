# Prompt update log — PU40

- prompts/plan-prompt/workers-01-farm-owner.md | changed | reading list annotates the four absent map docs; `ownerCapacityMultiplier` → `fatigueCapacityMultiplier`; `WorkerWorkOutcome` → `WorkerSeamState`; owner-not-a-WorkerState representation corrected; notes point at OWN-01..OWN-06
- prompts/plan-prompt/workers-02-foreman.md | changed | reading list annotates absent docs; FOR-01 no longer listed as resolved (0.9 floor vs hand's default 0.85); `MAX_SPEND_AUTHORITY_CENTS` line ref 839 → `workforce.ts:891`; caveat FOR-01..FOR-05
- prompts/plan-prompt/workers-03-equipment-operator.md | changed | reading list; "validated 1500–3200¢" corrected to the per-role machinery band 1800–3200¢ for `operator` (intro + persona); OPE caveat corrected
- prompts/plan-prompt/workers-04-field-worker.md | changed | reading list; notes keep the verified `soil_test` 1-3 business-day latency and point the caveat at FW-01..FW-06 instead of unrelated audits
- prompts/plan-prompt/workers-05-livestock-worker.md | changed | reading list; notes verify present/late/no_show duties and the 7-day bedding window, caveat now LW-01..LW-12 (led by LW-01)
- prompts/plan-prompt/workers-06-logistics-driver.md | changed | reading list; notes verify the 25-short-ton payload and frost/GVW gates, caveat now LOG-01..LOG-09 (led by LOG-01)
- prompts/plan-prompt/workers-07-milker.md | changed | reading list; specialty persistence corrected from `WorkerState` to the worker seam (`WorkerSeamState`); notes cite `SPECIALTY_FOR_OPERATION.milking = 'milker'` and `PARLOR_HOURS_PER_40_COWS = 2.5`; caveat MILK-01..MILK-06
- prompts/plan-prompt/workers-08-stockperson.md | changed | reading list; the `SPECIALTY_FOR_OPERATION` stockperson premise replaced by the live care-task gates; specialty persistence moved to the seam; caveat STK-01..STK-09
- prompts/plan-prompt/workers-09-spray-hand.md | changed | reading list; specialty field moved to the worker seam; caveat now SPRAY-01..SPRAY-07 (led by the caller-supplied `bufferM` block)
- prompts/plan-prompt/workers-10-machine-operator-specialty.md | changed | reading list; specialty field moved to the worker seam; mismatched MO-04 label dropped from the cold-start/lay-up/fuel bullet; caveat MO-01..MO-05
- prompts/plan-prompt/workers-11-neighbour-farmer.md | changed | reading list; neighbour counterparty-key premise softened (no neighbour key exists); notes no longer claim NF-01/NF-02 resolved; caveat NF-01..NF-06
- prompts/plan-prompt/workers-12-landlord.md | changed | reading list; "no named landlord ID exists" premise replaced by the named lessor `landlord-hansen` (40 acres, default in `create_lease`, resolved by `landlordReputationKey`) in intro, stage 1 and stage 11; caveat LL-02..LL-05

Counts: 12 changed, 0 verified, 0 skipped.
