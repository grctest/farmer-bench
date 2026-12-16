# Stage 3 - APH basis

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `insurance-engine.ts#aphYieldFromHistory` (425), `#harvestYieldsBefore` (471), `insurance.ts:367`.

## What works

APH is averaged from persisted harvest-log bushels/acres for years before the current one, keeping 4-10 years and backfilling short histories. The caller cannot pass a yield - the tool computes it from state. Non-finite/negative entries throw.

## What is broken

Same backfill caveat as the prevented-planting audit: the latest observed yield can stand in for missing history. Documented RMA practice, but it should be an explicit replacement yield.

## Fix

Use a published replacement yield for every crop and disclose it.
