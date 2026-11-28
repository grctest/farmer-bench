# 05 — Schedulable slots

## Question
Does `schedulableCrewSlots` enforce the machine/truck-slot cap on dispatch?

## Documented intent
`lat.md/scheduler.md:35`: `availableCrewHours` and `schedulableCrewSlots` "convert resources into schedulable slots".

## Source-verified trace
`src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots:483-496` takes only `(effectiveCrew, reserveHoursPerDay)` — no machine or truck argument — and returns `effectiveCrew` or `max(1, effectiveCrew - 1)`. Its comment (`:478-482`) says "new callers should use `crewSlotsAfterReserves`". Grep found no in-repo caller: only public re-exports at `public/engine.ts:806` and `public/engine-operations.ts:142`. The live dispatch path uses `crewSlotsAfterReserves` (`scheduler/index.ts:693`) and bounds trucks separately with `boundTruckSlots` (`:1357-1358`, `:1414-1416`).

## Verdict
**BROKEN contract (High).** The documented helper is dead and cannot enforce a machine/truck cap by signature. The capability exists elsewhere, but the named contract is stale.

## Fix
Wire `schedulableCrewSlots` into dispatch with machine/truck parameters, or remove it and update `lat.md/scheduler.md:35` to cite `crewSlotsAfterReserves`.

**Evidence:** source-verified (`capacity.ts#schedulableCrewSlots:483-496`, re-exports, `scheduler/index.ts:693,1357-1358,1414-1416`, `scheduler.md:35` committed-artifact).
