# Stage 2 — Best and worst assignment and working conditions

The owner can take high-judgment supervision and light direct work through the scheduler, with a published 12-hour day band and a 1.5x overtime band. Its fatigue model is not the hired-hand model: night hours never reach owner wellbeing.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Day band | `OWNER_OPERATOR_BANDS` `labor.ts:488-491` from `catalog/data/labour/labour.json` (`max_hours_per_day: 12`, `overtime_multiplier: 1.5`) | source-verified |
| 12 h activation gate | `registry-work-order-activation.ts:297-320`: fatigue ≥ 90 or score < 30 → `OPERATOR_EXHAUSTED`; `ownerHoursAfterBinding > 12` → `OWNER_HOURS_EXCEEDED` (enabling `end_day`) | source-verified |
| Overtime band at Night | `availableOperatorIds` `scheduler/index.ts:1904-1928`: night overtime allows up to `cap * 1.5` = 18 h | source-verified |
| Fatigue → capacity | `fatigueCapacityMultiplier` `scheduler/capacity.ts:111-129`, applied `capacityResourcesForState` `420`, `phaseCapacity` `487-507` (owner slot) | source-verified |
| Fatigue → slip | `slipForOperator` `scheduler/index.ts:211-235` uses `workOrderSlipRate` on owner wellbeing (`wellbeing-system.ts:165`) | source-verified |
| Fatigue accrual | `advanceOwnerWellbeing` `wellbeing-system.ts:66-127`: +6/h over 10 h, +6/h over 12 h, +4/night-hour, −18 rest day, −2 natural decay; hired hands use `fatigueGainForHours` (+5/h over 8) and −12/night (`labor.ts:163-168`, `336-339`) | source-verified |
| Night hours never supplied | `advanceOwnerWellbeingTick` passes `{hoursWorked, restDay, distress}` only (`labor-system.ts:423-428`); `nightHours` defaults to 0 (`wellbeing-system.ts:71,104-121`) | source-verified |
| Night order hours excluded | at Night the tick ignores `hoursByOperator` and resets `workedHoursToday` to 0 (`labor-system.ts:409-446`) | source-verified |
| Hired night exposure | `assign_task` tracks `nightWorkExposure`/`nightWorkRecoveryDays` for non-owner workers (`tools/registry/labor.ts:1391-1397`) | source-verified |
| Rest and availability | `ownerHasRoom` only gates Night binding; `supervisorAvailable` exempts the owner from rest/injury (`delegation.ts:68-75`) | source-verified |

## Trace

- Public action: `activate_work_order`/`manage_workforce` binding, `get_labour_status`, `end_day`.
- Handler: `registry-work-order-activation.ts:280-340`; `scheduler/index.ts` binding.
- Engine mutation: `wellbeing.workedHoursToday`, `fatigue`, `sleepDebt`, `stress`.
- Scheduler/Night: `advanceOwnerWellbeingTick` inside the labour tick; `runNightDomainPasses`.
- Persisted state/invariants: `extendedSystems.wellbeing` (validated by `validateWellbeing`).
- Observation/alert: `owner` observation block (`observe.ts:3944-3957`), `WELLBEING_STATUS` notice.
- Ledger/NAV: none (owner labour unpriced).
- Evidence: source-verified.

## Findings

- **OWN-02 (Medium):** owner fatigue diverges from the hired-hand model and night work is unpenalised: `advanceOwnerWellbeing` supports `nightHours`, but the only live caller never passes it (`labor-system.ts:423-428`), and Night order hours are not added to `workedHoursToday` because the Night branch ignores `hoursByOperator` (`labor-system.ts:409-446`). Hired hands get explicit night exposure and recovery (`tools/registry/labor.ts:1391-1397`). The contract's "same nightly recovery as hired workers" is not present (owner −18 on rest day vs hired −12; owner night-hours term always 0).

## Verdict

**Partially functional.** The 12 h day band, 18 h night overtime band, capacity and slip coupling are real; the night-work fatigue seam is unwired for the owner (OWN-02).
