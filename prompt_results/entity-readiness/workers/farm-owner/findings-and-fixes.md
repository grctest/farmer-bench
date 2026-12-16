# Findings and fixes - farm owner

## OWN-A1 - Owner daily cap is enforced on two paths, not on every binding (High)

- Evidence: `src/farmbench/tools/registry-work-order-activation.ts:300-315` refuses `OWNER_HOURS_EXCEEDED` at activation, and `src/farmbench/engine/scheduler/index.ts:1985-2003` checks the overtime band at Night. Day-phase dispatch (`availableOperatorIds`, same file) returns `ownerHasRoom() === true` without consulting `ownerHoursForState`, so already-active owner orders can progress past the cap in day phases while hired hands are re-checked every tick through `workerWithinDailyShiftCap` (`src/farmbench/engine/labor.ts:548-581`).
- Fix: move the `ownerHoursAfterBinding > OWNER_OPERATOR_BANDS.maxHoursPerDay` check into the shared dispatch path (or `operatorQualifiedForOperation`) and refuse with the existing `OWNER_HOURS_EXCEEDED` code.
- Positive regression: seed a farm where the owner has 11.5 h used; a day-phase dispatch of one more 2 h order is refused and the order stays queued.
- Negative regression: 6 h used; the same order binds and hours advance once.

## OWN-A2 - Owner hours bypass the shared worker daily-hours seam (Medium)

- Evidence: `recordOperatorHoursWorked` returns state unchanged for `W-owner` (`src/farmbench/engine/labor.ts:594-596`), so the owner is invisible to `operatorHoursWorkedOnDay` and to the worker-seam invariants; owner hours live only in `extendedSystems.wellbeing.workedHoursToday` (`src/farmbench/engine/scheduler/capacity.ts:549-567`, `src/farmbench/engine/labor-system.ts:381-423`).
- Fix: either persist an owner seam (or explicitly document wellbeing as the single owner authority and add an invariant tying it to owner orders), rather than leaving two parallel daily-hour ledgers.
- Positive regression: after a 5 h owner order, both the readout and the invariant see 5 h.
- Negative regression: a forged `workerSeams` entry for `W-owner` is rejected.

## OWN-A3 - Owner skill/performance factor is neutral (Medium)

- Evidence: `workerSkillFactor` returns `1` when the id is absent from `labour.workers` (`src/farmbench/engine/workforce.ts:1190-1196`); the owner is never in that list.
- Fix: add an explicit owner branch using a published owner skill/performance value, or document that owner work is intentionally neutral and remove the misleading generic lookup.
- Positive regression: a fatigued owner settles a lower lot value than a rested one.
- Negative regression: a hired hand's factor is unchanged by the owner branch.

## OWN-A4 - No explicit owner guard in payroll (Medium)

- Evidence: `settleWorkerPay` has no owner branch (`src/farmbench/engine/labor.ts:391-433`); the only reason the owner never draws wages is that it is absent from `labour.workers`, while the Night loop still contains a defensive `W-owner` branch (`src/farmbench/engine/labor-system.ts:698-708`) that the hierarchy invariant forbids from ever existing (`src/farmbench/engine/delegation.ts:144-153`).
- Fix: make the owner skip explicit in payroll settlement and reconcile the contradictory Night branch.
- Positive regression: a state with no owner worker posts no owner wage.
- Negative regression: injecting `W-owner` into `labour.workers` fails the invariant and never posts cash.

## OWN-A5 - Owner overtime is computed but economically inert (Low)

- Evidence: `ownerOvertimeHours` is uncapped `max(0, used - 12)` (`src/farmbench/engine/scheduler/capacity.ts:565`) and `ownerOvertimeMultiplier` is used only for the Night capacity check (`scheduler/index.ts:1990-1996`); owner hours cost 0 (`labor.ts:505`).
- Fix: document the band as a scheduling bound only, or drop the multiplier from the readout to avoid implying a wage effect.
- Positive regression: Night dispatch respects the 1.5x band.
- Negative regression: owner overtime never posts a ledger entry.
