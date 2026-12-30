# 02 — Care actions: do they actually move the welfare score?

Stage question: can an agent take care actions through the public tools that
raise the welfare score and therefore raise the sale multiplier?

## Design intent

`lat.md/community-welfare.md#Animal care` publishes the care ledger:
`CARE_TASK_SPECS` (feed, water, bedding, clean, vaccinate, deworm, foot_trim,
shear, inspect, vet, dispose, milking, tank_check, breeding, pond) and says
"care ledgers feed welfare scoring and livestock health without changing market
math". "Market math" here means the base catalog price; the welfare multiplier
is the bridge. `lat.md/livestock-systems.md#Welfare and husbandry` lists the
welfare score components: space, housing, health, bedding/SCC, care, facilities
and routine procedures.

## Source trace

- `src/farmbench/engine/care.ts#careStatus` computes `lastFedDays`,
  `lastWaterDays`, `lastBeddingDays`, `healthPenaltyPerDay` and `neglected` from
  the persisted ledger (`herd.care`).
- `src/farmbench/engine/livestock-welfare.ts#herdWelfare` folds the ledger into
  `careScore = clamp(10 - round(healthPenaltyPerDay * 4))` and, for layers, a
  `beddingScore` of `10` when bedding is fresh, `6` when never recorded and `3`
  when stale (`> 7` days).
- Live writers: `manage_livestock action=feed` →
  `registry-livestock.ts#feedLivestock` → `recordCareTask(..., 'feed')`;
  `manage_livestock action=water` → `#waterLivestock` →
  `recordCareTask(..., 'water')`; `husbandry_task` →
  `src/farmbench/tools/registry/animal-care.ts` → `recordCareTask` for
  water/bedding/clean/vaccinate/deworm/foot_trim/shear/inspect/vet/dispose;
  `manage_livestock action=collect/clean_incident/remediate_pen` also write the
  ledger (`registry-livestock.ts:2545,3051,3332,3443`).
- Preconditions: `husbandry_task task=water` needs the `water_system` structure
  and fails closed (`PREREQUISITE` / `WATER_EMPTY`); `manage_livestock
  action=feed` needs a matching ration lot (`INSUFFICIENT_INVENTORY`);
  `husbandry_task` binds crew hours (owner or a qualified, rested worker).

## Runtime evidence (`--seed 1`, arm `CARE`)

Starting state: herd `H-001`, 60 layers, confined, health 100, no care ledger.

| step | tool call | result |
|---|---|---|
| before | — | score **80**, band `good`, multiplier **1.034**; care 7, bedding 6 |
| feed | `manage_livestock {action:'feed', inventoryLotId:'L-002', quantityKg:50}` | `OK` |
| water | `husbandry_task {task:'water', operatorId:'W-owner'}` | `OK` |
| bedding | `husbandry_task {task:'bedding', operatorId:'W-owner'}` | `OK` |
| vaccinate | `husbandry_task {task:'vaccinate', operatorId:'W-owner'}` | `OK` (−5,000c) |
| vet | `husbandry_task {task:'vet', operatorId:'W-owner'}` | `OK` (−15,000c) |
| after | — | score **87**, band `excellent`, multiplier **1.05**; care 10, bedding 10 |

`get_herd_status` afterwards reports `hasLedger: true, lastFedDays: 0,
lastWaterDays: 0, lastBeddingDays: 0, lastVetDays: 0, neglected: false,
healthPenaltyPerDay: 0, reasons: []`.

## Verdict: pass

- The care ledger is written by the advertised tools and the same ledger moves
  `careScore` (7 → 10) and `beddingScore` (6 → 10), moving the score 80 → 87 and
  the multiplier 1.034 → 1.05.
- The uplift is observable in `get_observation` (`herds[].welfare` and
  `welfareCertification.herds[].premiumMultiplier`).
- Costs are posted (vaccinate 5,000c, vet 15,000c; `cashAfter` 9,980,000 from
  10,000,000), so the care step is a real paid input.

## Gaps / fixes

- **Daily water is a hard prerequisite.** `husbandry_task task=water` needs the
  `water_system` structure (present at opening); a 16-day seed-1 diagnostic
  (`probes/probe-winter-water.ts`) with daily feed + water + bedding held
  health 100 and welfare 87 (with or without a paid `waterAction=thaw`), so
  plain daily care is sufficient in the opening period. A skipped water day
  immediately shows a `HERD_HUNGER_THIRST` notice and starts eroding health.
- **No welfare delta on the care ledger readout.** `get_herd_status` reports the
  care ages (`care`) but not the resulting welfare score (see finding M-1). An
  agent must call `get_observation` to see whether a care action moved the score.
  Fix: include `welfare` in the `get_herd_status` payload
  (`src/farmbench/tools/registry/foundation.ts`).
- **Care ceiling is modest for a non-overstocked flock.** Fresh care moves a
  60-head layer herd from 80 to 87 because space (25) and health (20) already
  dominate; the reachable ceiling is 87 without procedure records. A
  `husbandry_task` cannot raise `procedureScore` (only routine procedures such
  as `tag_id` can). This is documented behaviour (`lat.md/livestock-systems.md`
  "prepared procedure history"), not a defect — but an agent that only takes
  care actions cannot reach 100.
- **No "care action failed" feedback for `feed` when the ration lot is missing
  in a way that names the enabling tool.** `INSUFFICIENT_INVENTORY` carries
  `inventoryLotId` and `speciesId` but no `enablingTool`; the agent must infer
  `order_input`. Low severity.
