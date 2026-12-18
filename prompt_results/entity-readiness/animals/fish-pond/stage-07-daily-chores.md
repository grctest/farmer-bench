# Stage 7 - Daily chores: best and worst practice

## Verdict

**Partial.** `manage_fish_pond action=care` is exposed, charges 500c once, raises health and sets the ration, and the Night tick credits the visit for three days - so care really changes survival and growth. But it reserves no crew capacity and excludes the owner entirely (FP-02), the published `CARE_TASK_SPECS.pond` row has no caller (FP-34), and a repeated same-day care is returned as an unregistered code (FP-21).

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_fish_pond` order 152.6, `phase: 'M/A/E'`; `action` defaults to `care`; `ration` optional | source-verified | pass |
| Reachable | Needs a stocked pond, an available **hired** worker (`state.labour.workers`), and not already cared today | source-verified | partial |
| Executed | `careForFishPond` (`animal-enterprises.ts:1452-1531`) posts 500c and writes health/stamps/ration | source-verified | pass |
| Effective | `+10 health` immediately; Night adds `+3` when cared within 3 days instead of `-2`; ration set | source-verified | pass |
| Observable | `POND_CARE` notice, `lastCareYearIndex/Day`, health in status | source-verified | pass |
| Settled / durable | `feed` debit / `cash` credit 500c; stamps persist | source-verified | pass |
| Best practice | Care every 3 days keeps the Night bonus and health near 100; 40 visits x 500c per 120-day cycle | source-verified | pass |
| Worst practice | No care: health `-2/night` (plus stress), growth stops below health 50, mortality stress rises | source-verified | pass |
| Recoverable | `WORKER_UNAVAILABLE` names `hire_worker`; `ALREADY_CARED` is unregistered -> `HARNESS_ERROR` | source-verified | partial |

## Trace

| Trace element | Value |
|---|---|
| Public tool / schema | `manage_fish_pond` - generated schema admits `action`, `pondId`, `ration` (plus common keys); `points` is read by the repair branch but rejected by the schema (FP-33). |
| Registration / availability | `cropAnimalExpansionToolEntries`, order 152.6, domain `livestock`, `phase: 'M/A/E'`; no state predicate. |
| Handler | `manage_fish_pond` invoke (`crop-animal-expansion.ts:737-808`) -> `careForFishPond` / `aerateFishPond` / `treatFishPond` / `repairFishPond`. |
| Engine mutation | `careForFishPond` writes `healthPct = min(100, health+10)`, `lastCareYearIndex/Day`, `ration`; appends a `POND_CARE` notice. |
| Scheduler / Night caller | `advanceAquacultureNight` reads the care stamp (`caredRecently = same year && day - lastCareDay <= 3`, `animal-enterprises.ts:873-875`). |
| Persisted state / invariants | `lastCareYearIndex`, `lastCareDay`, `healthPct`, `ration`. `ration` is not validated by `assertExpansionState`. |
| Observation / alert | `POND_CARE` notice mapped to `manage_fish_pond` (`observe-alerts.ts:4490`); `POND_CARE_DUE` (`animal-enterprises.ts:1076-1078`). |
| Ledger / NAV | `feed` debit / `cash` credit 500c (`animal-enterprises.ts:1489-1493`). Nothing is charged to `labor` or `wages`, and no worker hours are recorded. |
| Exact source symbols | `POND_CARE_COST_CENTS`, `careForFishPond`, `CARE_TASK_SPECS.pond`, `workerAvailable`. |
| Evidence class | source-verified |

## Findings

- **FP-02 (Medium, preserved)** - care/aerate/treat require an available hired hand (`workerAvailable` over `state.labour?.workers`) but reserve no hours: `workerSeams.hoursWorkedToday` is not updated, no work order or chore slot is booked, and the 500c is charged to `feed`, not wages. The owner (`W-owner`) is not in `workers[]`, so an owner-only farm cannot care for a pond at all - unlike apiary chores, which let a fit owner cover when no hand is available (`beeChoreWorkerAvailable`). Fix: reserve crew hours through the scheduler capacity seam (or record a care task with worker hours), allow a fit owner as operator, and post the wage. Regression: positive - one worker cannot care for all 20 ponds in one phase for free; negative - an owner-only farm can still care once per pond per day.
- **FP-34 (Low)** - `CARE_TASK_SPECS.pond` (`care.ts:155-161`, 1 hour, 500c, healthDelta 10, duty `care`) has no live caller: `careForFishPond` neither calls `recordCareTask` nor reads the spec. The published task and the actual handler can drift. Fix: route pond care through `recordCareTask(state, pondId, 'pond', clock)` or delete the spec. Regression: positive - the care ledger records the pond visit; negative - a second visit the same day is refused with a registered code.
- **FP-37 (Low)** - care/aerate/treat do not check cash before posting (repair does), so they can drive `cashCents` negative with no enabling tool.
- **FP-21 (Critical)** - `ALREADY_CARED`, `ALREADY_AERATED`, `ALREADY_TREATED` and `NOTHING_TO_REPAIR` are unregistered result codes.

## Proposed regressions

- Positive: a cared pond for 120 Nights with care every 3 days keeps `healthPct` high and reaches `harvestReady`.
- Negative: skipping care drops health and stalls growth below 50; a second care on the same day returns a registered refusal and charges nothing.
