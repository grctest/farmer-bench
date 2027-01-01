# Stage 12 — Scripted recovery

## Promise

`recoverScriptedMachinery` / `borrowScriptedOperatingReserve` tolerate only their documented codes and throw otherwise.

## Observed

`src/farmbench/runner/scripted-recovery.ts#recoverScriptedMachinery` repairs paused/queued work-order machines and resumes them through `activate_work_order` with `operatorId: 'W-owner'`. Primary machine repair accepts no failure code; other work machines tolerate only `MACHINE_AT_FULL_CONDITION` and `INSUFFICIENT_CASH`; resume tolerates only `SMOKE_RESTRICTED`, `LIGHTNING_WINDOW`, `OPERATOR_EXHAUSTED`, `OWNER_HOURS_EXCEEDED` and `MACHINE_OUT_OF_SERVICE`; missing machines throw `TypeError`; any other code throws.

`#borrowScriptedOperatingReserve` draws only the shortfall up to available operating credit and throws on any `borrow_operating_line` failure.

Live callers are in `src/farmbench/runner/scripted-day-loop.ts:303` and `:334`. The throw paths are direct source-verified; no synthetic repair failure was injected in this audit.

## Verdict

**Works by source inspection.** Tolerated sets match the documented guard codes and unexpected codes fail loudly.

## Fix

None.
