# Stage 7 — Daily chores

Verdict: works. Evidence: source-verified.

`CARE_TASK_SPECS:54-135` covers feed/water/bedding/inspect/vet/dispose; `ROUTINE_PROCEDURES.dehorn/castrate/tag_id/hoof_trim/dental:35-89` explicitly allow `beef_cow_calf`, with operator skill and cash gates (`applyRoutineProcedure`). The stale "no dehorn/castrate/tag ids" finding is fixed. Grazing moves are real (`checkRotation`/`grazePaddock`), and `species-husbandry.ts` publishes due-work alerts; `labor-system.ts`/Night systems run them.

A skipped or blocked chore leaves an observable due state rather than silently applying benefit; a routine cannot be claimed twice in a tick (`species-husbandry.ts:56-65`, `routine-husbandry.ts` claim guards).
