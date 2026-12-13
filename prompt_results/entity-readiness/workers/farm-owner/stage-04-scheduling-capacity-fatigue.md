# Stage 4 — Scheduling, capacity, fatigue and the 12-hour cap

The owner's fatigue changes scheduled capacity and slip risk, and the day band is enforced at activation. The cap is not enforced through the shared per-operator seam, because the owner is deliberately excluded from it.

## Evidence matrix

| Item | Exact source symbol | Evidence |
|---|---|---|
| Capacity multiplier | `fatigueCapacityMultiplier` `scheduler/capacity.ts:111-129` (floored 0.5) → `capacityResourcesForState` `420` → `phaseCapacity` `487-507` | source-verified |
| Slip | `slipForOperator` `scheduler/index.ts:211-235` (owner uses `workOrderSlipRate`) | source-verified |
| Day cap | `OWNER_OPERATOR_BANDS.maxHoursPerDay` 12 (`labor.ts:488-491`), enforced at activation (`registry-work-order-activation.ts:297-320`) | source-verified |
| Night overtime band | `availableOperatorIds` `scheduler/index.ts:1904-1928` (cap × 1.5 = 18) | source-verified |
| Seam excludes owner | `recordOperatorHoursWorked` returns state unchanged for `W-owner` (`labor.ts:562-570`); `withinOperatorDailyShiftCap` therefore cannot see owner order hours (`536-555`) | source-verified |
| Chore hours | owner chores are excluded from the seam too (`tools/registry/labor.ts:1371`), and `assign_task` is unavailable owner-only (`1133-1135`) | source-verified |
| Night persistence | owner day-end state advanced and persisted by `advanceOwnerWellbeingTick` (`labor-system.ts:396-446`) inside the tick before `runNightDomainPasses` | source-verified |
| Hours readout | `ownerHoursForState`/`ownerHoursStatusForState` (`capacity.ts:567-585`, `labor-system.ts:149-162`) | source-verified |

## Trace

- Public action: `activate_work_order`, `manage_workforce` bind, `end_day`.
- Handler: `registry-work-order-activation.ts:280-340`.
- Engine mutation: wellbeing hours/fatigue; worker seams untouched for the owner.
- Scheduler/Night: capacity/resources, `advanceOwnerWellbeingTick`, `runNightDomainPasses`.
- Persisted state/invariants: `wellbeing`, `workerSeams` (hired only).
- Observation/alert: `ownerHoursUsed/Budget/Cap`, `projectedHoursAfterBinding`.
- Ledger/NAV: none.
- Evidence: source-verified.

## Findings

- **OWN-07 (Low):** the audit contract's `ownerCapacityMultiplier` no longer exists; the live symbol is `fatigueCapacityMultiplier` (`scheduler/capacity.ts:111-129`). `dailyLaborCycle` (`labor-system.ts:172-205`) is also exported but only called inside `labor-system.ts`.
- **OWN-05 (Low):** there are two cap authorities for the same day: activation rejects above 12 h (`OWNER_HOURS_EXCEEDED`) while Night binding allows up to 18 h, and the shared daily seam is bypassed for the owner (`labor.ts:562-570`). The overtime band is documented, but `workerWithinDailyShiftCap` is meaningless for the owner and a day's totals differ by entry path.

## Verdict

**Fully functional** for capacity/slip coupling and cap enforcement, with OWN-05 as a Low consistency note.
