# Stage 3 — Execution (v4, seed 1)

**Works.** `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure:125-250` gates on skill and cash, rolls a seeded draw on the `husbandry.routine` stream (`:156-163`), posts a balanced `veterinary`/`cash` ledger entry (`:192-200`), derives `finance.cashCents` from the freshly posted ledger, and appends a bounded record with procedure id/day/complication. The `manage_livestock` action table still dispatches all five procedures (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1395-1399`).

**Fix landed (F3).** On complication, `routine-husbandry.ts:164-204` now sets `complicationCostCents = round(cost*0.5)`, `withdrawalTicks = COMPLICATION_WITHDRAWAL_DAYS*4`, calls `recordTreatment(...)` (`:168-177`), stamps `followUpDueDay` on the record (`:184-190`), and posts a second ledger entry. This closes the v3 "health dent only" finding.

**Fix landed (F4).** The record cap is now a ring: `const kept = records.length >= MAX_PROCEDURES_PER_HERD ? records.slice(records.length - MAX + 1) : records` (`:144-148`), so the 365-day run no longer ends with 101 `RECORD_CAP_EXCEEDED` rejections.

**Agent impact.** Execution is paid, seeded, bounded, and now consequential. V1 (ledger-derived cash) remains intact. Source-verified, runtime not re-probed for the complication draw itself.
