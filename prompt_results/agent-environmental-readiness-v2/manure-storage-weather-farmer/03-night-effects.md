# Stage 3 — Night effects

**Question:** does the Night pass charge overflow and cure compost with booked turn labour?

**Source-verified — yes.** `src/farmbench/engine/finance-system.ts:147` calls `advanceManureStorageNight(next, ctx.clock, ctx.seed)` inside the night settlement sweep, so the seam is wired into a 365-day run, not a standalone helper.

`src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` (lines 444-544):

- computes `after = max(0, levelKg + generation - drawdown)` per facility; if `after > capacityKg`, it charges `MANURE_STORAGE_KINDS[kind].overflowFineCents` through `pay(..., 'fines')` (a real ledger/cash posting, `manure-storage.ts:200-235`) and emits a `MANURE_OVERFLOW` notice;
- clamps `levelKg` to capacity, so a fine is charged without minting phantom volume;
- cures a windrow only when `turnCount >= COMPOST_TURNS_REQUIRED && age >= COMPOST_CURE_DAYS`; on the transition it adds `COMPOST_CURE_LABOUR_HOURS = 2` to the windrow's `labourHours` and stamps `curedOnYearIndex`/`curedOnDay`;
- persists `manureStorageLastHerdKg` for the next night's delta.

`turnCompost` (lines 743-786) separately books `COMPOST_TURN_LABOUR_HOURS` on each turn, enforces a 7-day minimum interval and refuses an already-cured windrow. `buildCompostPile` debits feedstock mass from the facility and records feedstock species plus a documented mass shrink (`COMPOST_FINISHED_SHARE`, `lostKg`).

**Verdict:** fully functional. Overflow is a real cash fine, and turn/cure labour is persistent state rather than a notice. No finding at this stage beyond the estimator-labelling note in stage 2.
