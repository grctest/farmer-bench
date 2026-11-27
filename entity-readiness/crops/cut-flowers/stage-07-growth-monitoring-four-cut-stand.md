# Stage 7 — Growth, monitoring and the four-cut stand

**Gate result:** Exposed ✓ (generic stand tools) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-01, CF-04, CF-10).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Crop development`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Stand creation seeds GDD, quality, uptake, sensitivities and a predicted flowering day | `phenology.ts#createCropStand:293-345` | source-verified | Executed ✓ (generic) |
| Daily advance folds climate and quality into persisted stand history | `phenology.ts#advanceStandDayWithClimate`, `#effectiveGddForDay:915`, `#photoperiodFactor:871`, `#dailyQualityProduct` | source-verified | Effective ✓ (generic) |
| `gddForDay`/`stageForGdd` advance a single season ladder | `phenology.ts:348,374`; `STAGE_GDD_FRACTIONS:109-118` | source-verified | Effective (single-cycle) |
| `get_field_status` publishes population/stage/GDD but no cut counter or next bloom | `observe-views.ts#projectFieldBlocks:1589,1624,1699`; `observability.ts#getFieldStatus:399` | source-verified | **Observable ✗** (CF-10) |
| No `cutNumber`, `cutsCompleted` or per-cut GDD field exists on `CropStand` | `phenology.ts` stand interface/`createCropStand:293-345` | source-verified | **Effective ✗** (CF-04) |
| Stand regrowth is implemented only for the alfalfa perennial branch | `crop-completion.ts:1262-1283` (alfalfa) vs `:2394` flower branch absent | source-verified | Repeatable ✗ (CF-04) |
| Water/nitrogen stress accumulates in quality history for existing crops | `phenology.ts:575-596`; `agronomy.ts` | source-verified | Effective (generic) |

## Full trace

- **Public tool / action + schema.** `get_field_status`, `get_observation`, `scout_field`, `activate_work_order`; read-path schemas in `observability.ts:399` and `tools/registry/observe.ts#observeToolEntries`.
- **Registration / availability predicate.** `tools/registry.ts:578,714,736`; observation tools phase `*`; no flower stand to observe.
- **Handler.** `getFieldStatus.invoke` → `observe-views.ts#projectFieldBlocks:1589`; stand data originates from `crop-completion.ts#applyCropWorkOrderCompletion:2394` and `phenology.ts#createCropStand:293`.
- **Engine mutation.** `runTick:80-106` → `agronomy.ts#createAgronomySystem:775` → `phenology.ts#advanceStandDayWithClimate`, persisting `gddAccrued`, `stage`, `dailyQuality`, `qualityHistory`. No flower stand enters this path.
- **Scheduler / Night caller.** `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`; `assertStateInvariants:102-104` each tick.
- **Persisted state and invariants.** `field.cropStand` fields validated at `state/invariants.ts:830,908-931`; no cut counter to validate.
- **Observation / alert.** `buildObservation:2280` and `noticeEnablingTool:2309` publish generic stand facts; no flower cut/bloom/grade outlook.
- **Ledger / NAV settlement.** Growing stand value is in `scoring.ts#cropValueCents` for existing crops; none for flowers.
- **Exact symbols.** `phenology.ts:19,109,293,348,374,871,915`; `crop-completion.ts:1262,2394`; `observe-views.ts:1589`; `observability.ts:399`; `tick.ts:80`; `state/invariants.ts:830`.

## Defects

CF-04 (Critical): no per-cut counter, no per-cut GDD cycle and no regrowth loop for cut flowers. CF-10 (Medium): an agent cannot see a lagging stand, next bloom enabling tool or cut number.
