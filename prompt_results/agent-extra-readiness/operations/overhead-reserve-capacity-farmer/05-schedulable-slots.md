# 05 — Schedulable slots

## Question
Does `schedulableCrewSlots` enforce the machine/truck-slot cap on dispatch?

## Documented intent
Docs: `scheduler.md#Capacity` names `schedulableCrewSlots` as converting resources into schedulable slots.

## Source-verified trace
`capacity.ts#schedulableCrewSlots`:483-496 takes only `(effectiveCrew, reserveHoursPerDay)` — **no machine or truck argument** — and returns `effectiveCrew` or `max(1, effectiveCrew-1)`. Grep found no in-repo caller: it is only re-exported at `public/engine.ts`:806 and `public/engine-operations.ts`:142. The live path uses `crewSlotsAfterReserves` instead; truck slots are bounded separately by `boundTruckSlots` in `scheduler/index.ts`:1357-1358,1413-1416.

## Runtime probe
Not probed (no caller exists to probe).

## Verdict
**BROKEN (High):** the documented helper is dead and cannot enforce a machine/truck cap by signature. The capability exists elsewhere, but the named contract is stale.

## Finding and fix
Either wire `schedulableCrewSlots` into dispatch with machine/truck parameters, or remove it and update `scheduler.md#Capacity` to cite `crewSlotsAfterReserves`.

**Fix:** High
