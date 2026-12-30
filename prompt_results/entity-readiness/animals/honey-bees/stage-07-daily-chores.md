# Stage 7 — Daily chores (best and worst)

**Verdict: Partially functional.**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees` exposes `feed`, `water`, `treat`, `requeen`, `split`, `place`, `reposition`, `harvest`, `clean_storage`, `dispose_colony`, `sell_hive`, `plan_move`, `stand_upkeep` | `apiary.ts`, `registry-livestock-bees.ts`, `registry-apiary-upkeep.ts` | source-verified |
| Reachable | Every chorus handler first calls `beeChoreBlocked(state, chore, colonyId)`, blocking with `WORKER_UNAVAILABLE` when no fit owner/worker is available | `beeChoreBlocked`, `labor-system.ts#beeChoreWorkerAvailable` | source-verified |
| Executed | Chores mutate persisted `state.apiary[]` (syrup, water, mite treatment, queen status, split records) and post a ledger entry per action | `registry-livestock-bees-actions.ts`, `registry-apiary-harvest.ts` | source-verified |
| Executed | Direct-charge counter: `withApiaryChoreCount` stamps `chorePhaseKey`/`choreCount`, caps at `APIARY_CHORE_PHASE_CAP` (8), then posts one-keyed overtime (professional_fees/cash) and a `CHORE_CAP_EXCEEDED` notice | `registry-livestock-bees.ts#withApiaryChoreCount` | source-verified |
| Effective (gap) | Chores do **not** create a scheduler work order, reserve worker hours, or decrement availability. `beeChoreWorkerAvailable` only checks that some worker could take `BEE_CHORE_HOURS[chore]`; the same worker remains available for unlimited subsequent chores | `labor-system.ts#beeChoreWorkerAvailable`, `registry-livestock-bees.ts` (no `workOrders` write) | source-verified |
| Effective | Harvest charges real extraction labour via `apiaryExtractionLabour` (state/owner wage), `harvestApiaryHoney` once per apiary day and calls `beeChoreBlocked` | `registry-apiary-harvest.ts#harvestApiaryHoney` | source-verified |
| Observable | Blocked chore returns `WORKER_UNAVAILABLE` with `enablingTool: rest_worker` and applicable `workerIds`; chore count published via `get_apiary_quality` | `beeChoreBlocked`, `foundation.ts#apiaryQuality` | source-verified |
| Settled | Wages: harvest posts labour/cash once; extra chores past cap post overtime once-keyed. Feed/treat/requeen/split post product cost once | handlers | source-verified |
| Durable | `chorePhaseKey`/`choreCount` persist on the colony record; `APIARY_CHORE_PHASE_CAP` per colony/phase | `invariants-livestock.ts` | source-verified |

## Trace

`manage_bees` → `manageBees` → `manageBeesCore` → per-action handler → `beeChoreBlocked` (availability only) → state mutation + ledger → `withApiaryChoreCount` (phase counter, cap, overtime).

## Findings

- **F-01 (High, HB-01 — still open):** bee chores are "direct-charge": they check that an owner or hired hand exists at the instant of the call but never bind a qualified worker, queue an assignment, or consume worker hours. A single available worker therefore supports unlimited same-phase chores across colonies (each capped independently at 8) with no scheduler contention, and `rest_worker` recovery is not required. This fails the stage gate "each chore binds capacity / binds a qualified resource". The same pattern is used by harvest's `beeChoreBlocked` check.
- **F-05 (Medium, HB-03):** capability failures mostly return `VALIDATION_ERROR` rather than dedicated apiary codes.
- Blocked chores are not charged and leave state untouched (`result.state === state` short-circuits the chore counter), so a blocked chore is recoverable rather than paid and forgotten.
