# Stage 7 - Daily chores

## Verdict

**Partially functional.** Care, aeration, treatment and repair are real paid state changes with once-per-pond-day guards, and care buffers the next Nights' mortality. But none of them binds worker hours (FP-02), and the published pond care task cannot be recorded against a pond.

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_fish_pond` action `care` (default), `aerate`, `treat`, `repair`; `get_fish_pond_status` lists `pondActions` | `crop-animal-expansion.ts` | source-verified |
| Reachable | Requires a stocked pond, cash, and an available worker for 1 h (`WORKER_UNAVAILABLE` -> `hire_worker`); care/aerate/treat are once per pond-day | `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond` | source-verified |
| Executed | Care: 500c to `feed`, health +10, stamps care day and ration. Aerate: 800c fuel, oxygen +30. Treat: 1,200c veterinary, disease -50, health +5. Repair: 400c/point to `repairs` | the four handlers | source-verified |
| Effective | A care visit within the last 3 days gives `+3` health per Night instead of `-2`; ration over/under also applies | `advanceAquacultureNight` | source-verified |
| **Labour gap** | Worker availability is a pure predicate: no worker hours, shift load or wage is updated. The 500c is booked to `feed`, not wages. Repair has no worker check at all. | `careForFishPond` and siblings | source-verified (FP-02) |
| **Care-task gap** | `CARE_TASK_SPECS.pond` exists (1 h, 500c, +10 health, duty `care`), but `recordCareTask` only indexes `state.livestock` by herd id; a pond id never matches, and `careForFishPond` does not call it. The spec is unreachable for ponds. | `src/farmbench/engine/care.ts#CARE_TASK_SPECS`, `#recordCareTask` | source-verified (FP-02) |
| Observable | `POND_CARE` notice; status publishes health, survival, oxygen, disease, condition; alerts name the enabling tool | `careForFishPond`, `advanceAquacultureNight` | source-verified |
| Recoverable | A blocked action names `hire_worker`; a same-day repeat is refused without charging | handlers | source-verified |
| **Preview drift** | `advance_aquaculture_night` always projects `growthDays + 1`, ignoring the health >= 50 gate and the `under` ration's 0.5 | tool entry 152.7 vs `advanceAquacultureNight` | source-verified (FP-12) |

## Trace

The chores are economically meaningful: 500c buys +10 health now and +3/night for three nights, which feeds survival and harvest grade. The labour model is the weakness: the same "is a worker available" predicate is used as in the bee chores, with no hour consumption or wage posting, and the shared care-task table's pond entry is dead because the recorder is herd-only.

## Findings

- **FP-02 (Medium)** - pond chores do not bind labour; `CARE_TASK_SPECS.pond` is unreachable through `recordCareTask`.
- **FP-12 (Low)** - the Night preview tool disagrees with the real growth rule.
