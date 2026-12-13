# Stage 7 - Daily chores

## Verdict

**Partially functional.** Every advertised chore exists and mutates persisted colony state, and each is gated on an available worker. But no chore spends worker hours or posts a wage: the only labour money is harvest extraction and reposition move cost, plus overtime after 8 direct-charge chores in a phase (HB-06).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | One `manage_bees` entry dispatches `place`, `feed`, `water`, `treat`, `requeen`, `split`, `reposition`, `harvest`, `clean_storage`/`ventilate_storage`, `storage`, `grade`, `extraction`, `forage`, `standing`, `dispose_colony`, `sell_hive`, `establish`, `plan_move`, `stand_upkeep`, contract `offers`/`accept_contract`/`cancel_contract`/`inspect_contracts` | `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool`, `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore` | source-verified |
| Reachable | Each chore checks `beeChoreWorkerAvailable` with its catalog hours (place 1, feed 1, water 0.5, treat 2, requeen 1, split 2, reposition 2, harvest 4, clean_storage 1); failure returns `WORKER_UNAVAILABLE` with the required hours and `rest_worker` | `src/farmbench/engine/labor-system.ts#BEE_CHORE_HOURS`, `#beeChoreWorkerAvailable`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#beeChoreBlocked` | source-verified |
| Executed | Every chore mutates `state.apiary` (health, water, mite treatment, queen status, honey, smoke taint, placement) and most post a targeted ledger entry (inventory, chemical, veterinary, utilities, professional fees) | the `manageBees*` handlers | source-verified |
| **Labour defect** | Availability is a pure predicate; worker hours, shift load and pay are never updated by feed/treat/requeen/split/water/place/clean_storage. Only `harvest` posts extraction labour and `reposition` posts a move cost. | `BEE_CHORE_HOURS`, `beeChoreWorkerAvailable`, `manageBees*` | source-verified (HB-06) |
| Capacity | Direct-charge chores increment a per-colony per-phase counter; after 8, a once-per-colony-phase overtime entry (0.5 h at the loaded wage, 900c) and a `CHORE_CAP_EXCEEDED` notice | `src/farmbench/tools/livestock/registry-livestock-bees.ts` (`withApiaryChoreCount`), `src/farmbench/engine/apiary-quality.ts#apiaryChoreOvertimeCost` | source-verified |
| Observable | Overtime is reported as `domainCode`, `overtimeCents`, `choreCount`, `choreCapacityBound`; worker failure names hours and recovery | `withApiaryChoreCount`, `beeChoreBlocked` | source-verified |
| Durable | `chorePhaseKey`/`choreCount` live on the colony and reset on phase change; the overtime once-key lives in the ledger | `ApiaryState`, `apiaryChoreOvertimeOnceKey` | source-verified |
| Recoverable | Blocked chore is not paid and not forgotten: it returns the enabling tool and, when workers exist, their ids | `beeChoreBlocked` | source-verified |

## Trace

The chore surface is broad and each handler is defensive (live colony, catalog product, inventory lot, funds). The capacity model is a counter with a soft cap: the ninth chore still executes and is charged overtime once, so repeated chores in one phase are not actually bounded after the first overtime entry.

The labour model is the gap. `beeChoreWorkerAvailable` answers "is a fit worker free for N hours" but nothing reserves those hours or pays them; the `DIRECT_CHARGE_CHORE_ACTIONS` comment says these chores "charge labour directly", yet the only charges are the overtime entry and the two priced actions. On an owner-only farm the gate reads wellbeing fatigue, but the failure payload still names `rest_worker` as the enabling tool even though no hired worker exists.

## Findings

- **HB-06 (Medium)** - bee chores check worker availability but never consume worker hours or post wage expense; the phase cap is soft and overtime is charged only once per phase.
