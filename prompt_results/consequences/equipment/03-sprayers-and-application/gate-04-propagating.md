# Gate 4 - Propagating

Evidence class: **source-verified**. Runtime not probed.

## Trace

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field` (15), `manage_sprayer` (93.1), `hire_contractor` (72), `activate_work_order` (12), `record_spill`/`contain_spill` (58/59) |
| Registration/availability predicate | `availableToolsForState`; spray operator certifications |
| Handler | `registry-work-orders.ts#createSprayWorkOrder`; `registry/machinery/hire-contractor.ts` spray branch |
| Engine mutation | `crop-operations.ts#applySprayWorkOrder` -> field efficacy/damage/seedbank; `crop-interventions.ts#applySprayDriftComplaints` -> `community.ts#recordDriftComplaint`; `crop-completion-harvest.ts#harvestBeeHazardFactor`; `bees.ts` drift/contract settlement; `registry-work-order-activation.ts` REI override |
| Scheduler/Night caller | `createSchedulerSystem`; `createApiarySystem`; `createFinanceSystem` |
| Persisted state | field efficacy/damage/carryover/resistance; neighbour standing and complaint records; colony health and contract settlement; worker fatigue/morale/injury; machine condition |
| Observation/alert | `SPRAY_DRIFT_COMPLAINT`; pest/resistance readouts; `REI_OVERRIDE_ILLNESS`; bee contract and hive observations; `get_field_status` |
| Recovery action | Notify pollinators, clean sprayer, rotate chemistry, scout, pay fines, crew rest |
| Buyer/disposal gate | Neighbour standing -> buyer terms; food-safety lot holds for livestock products; crop grade for PHI |
| Ledger/NAV settlement | Fine postings, standing-priced spray handling (opt-in), bee contract fee dock, crop value at harvest |
| Exact source symbol | `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`; `src/farmbench/engine/community.ts#recordDriftComplaint` |
| Evidence class | source-verified |

## Propagation paths verified

| Path | Mechanism | Source |
|---|---|---|
| Spray -> crop | Efficacy cuts pest/weed control; over-rate `sprayDamage` haircuts yield; PHI forces `sample` grade | `crop-operations.ts`; `agronomy.ts` lines 1645-1713, 1832; `crop-completion-harvest.ts` |
| Spray -> pollinators | Bloom insecticide destroys part of pollination at harvest; pollinator notice cuts apiary drift loss and beekeeper fallout | `crop-completion-harvest.ts#harvestBeeHazardFactor`; `bees.ts` lines 1191-1239, 1745-1765 |
| Spray -> neighbours | Downwind exposure roll files a complaint, moves standing and terms | `applySprayDriftComplaints`; `recordDriftComplaint` |
| Spray -> workers | REI entry override adds fatigue, morale loss and a 2-day injury, plus a spray-label violation | `registry-work-order-activation.ts` lines 729-810 |
| Spray -> shared equipment | Uncleaned shared machine carries weed resistance to the next field, capped | `crop-operations.ts#weedResistanceForOrder` lines 181-252 |
| Spray -> contractor capacity | Custom spray books the per-service crew-day pool and settles through the same `applySprayWorkOrder` | `contractor-capacity.ts#bookContractor`; `hire-contractor.ts` line 1162 |
| Spray -> stored lots | Only via `createDairyProductSpill`, which itself needs a machine spill; no crop-lot residue stamp exists | `machinery-system.ts` lines 2142-2159; `dairy-operations.ts#createDairyProductSpill` |
| Spray -> water | Buffer/complaint against a `water_body` neighbour; no water-body state is mutated | `community.ts#driftComplaintRisk`; `infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` |

## Required proof

Real paths reach crops, pollinators/animals, neighbours, stored lots, workers,
water, shared equipment/crew and contractors: **partially verified**. Crops,
pollinators, neighbours, workers, shared equipment and contractors are
source-verified. Stored lots are reached only through an unreachable machine
spill, and water bodies are represented only by neighbour standing, not by a
mutable water lot (a documented boundary, not a silent omission).

**Verdict: Partially functional.**
