# Stage 2 - Qualification gate

`src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` (`index.ts:287`).

## What it checks (source-verified)

Owner (`:294-310`): fatigue >= 90 refused; for `haul`/`transport_machine` the CDL gate applies via `cdlGateForHaul` with `FARM_CDL_EXEMPT_MILES`; otherwise allowed.

Hired hand (`:311-400`): employed; foreman barred from delegate-work operations (`foremanCanAssignOrder`); `workerAvailable` (employed, not injured/ill, no booked time off, fatigue < 90, hours within 1.5x shift - `engine/labor.ts:465-476`); `workerWithinDailyShiftCap` (`labor.ts:522-555`); committed spray-duty block; field-work skill floor; mapped specialty from `SPECIALTY_FOR_OPERATION`; earned spray credentials; CDL for haul.

## Live callers

- Dispatch: `index.ts:935` (pause check), `:1270`/`:1290` (queued binding and preferred/delegated operator), `:1752` (resume pass).
- Observation readout: `observe-views.ts:1654`, `:4092`, `:4108`, `:4692`.
- Public barrel re-export through `scheduler/index.ts`.

So the gate is not advisory: an unqualified candidate is never selected, and an already-bound unqualified operator is paused (`:935`).

## What works

The gate is the single qualification authority for auto-dispatch and is mirrored by the booking tool's own checks (`registry-work-order-activation.ts:300-500`).

## What is missing

- The owner branch does not check injury, retirement or death despite `lat.md/scheduler.md:63` claiming it does (F1); `OwnerWellbeingState` has no injury field (`wellbeing-system.ts:21-36`).
- The owner branch checks fatigue only, while activation also refuses a wellbeing score < 30 (F2).
