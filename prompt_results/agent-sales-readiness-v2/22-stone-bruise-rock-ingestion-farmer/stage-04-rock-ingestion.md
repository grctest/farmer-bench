# Stage 4: Rock ingestion

**Auditor question.** Trace rockIngestionOutcome; does hitting rock without a trap cause real damage and repair cost?

## Design claim

An untrapped rock strike should debit cash and damage machine condition.

## Source-verified evidence

`engine/harvest.ts#rockIngestionOutcome` (`:410-424`) returns `damageCostCents=25,000` and `downtimeDays=2` when `rockPresent && !trapEngaged`. Live caller `engine/crop-completion.ts:1897-1903` derives `trapEngaged` from effect data or `harvestMachine.rockTrap.engaged`; `crop-completion.ts:2494-2503` posts `repairs`/`cash` for the ingestion bill. A second seed-rolled stone strike at `:2446-2480` posts another repair and applies `withRecomputedResale` condition loss.

## Runtime / artifact evidence

Pure-helper probe: no-trap `{"damageCostCents":25000,"downtimeDays":2}`; trapped `{"damageCostCents":0,"downtimeDays":0}`. Runtime-probed pure helper; no dispatcher-observed harvest in the seed-1 year.

## Verdict

**WORKS — real damage bill, real condition write-down and real downtime.**

## Fix

None for damage itself; see stage 7 for the mitigation lever.

