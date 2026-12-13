# Integrated two-enterprise stages 1-7 (bees + crop pair)

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not
re-probed.

Shared plumbing: both domains live in one `FarmState` (`src/farmbench/engine/state/types.ts#FarmState`),
advance in one tick (`src/farmbench/engine/tick.ts#runTick`), and are validated together
(`src/farmbench/engine/state/invariants.ts#assertStateInvariants`). Dispatch: `normalizeToolArgKeys`
-> `validateToolArgs` -> `invokeTool` (`src/farmbench/tools/registry-types.ts:358`,
`src/farmbench/runner/dispatcher.ts:1283,1472`).

## Stage 1: Orientation

- **Tools:** `get_field_status`, `get_apiary_quality`, `get_profit_levers`, `get_observation`.
- **Verified:** apiary quality reads are derived (`src/farmbench/engine/apiary-quality.ts`); field
  status is a foundation read.
- **Not verified:** that observation names both domains' care/work deadlines in one view.
- **Matrix:** Exposed pass; Observable partial.

## Stage 2: Shared input (bees -> crop)

- **Verified:** `manage_bees place` persists placement; `pollinationFactor`
  (`src/farmbench/engine/bees.ts:690-714`) is called through the canonical path
  (`src/farmbench/engine/agronomy-field-weather.ts:8-28`); `CROP_POLLINATION` carries per-crop hive
  density and sensitivity (626-649); `effectiveHives` is the persisted colony count (783).
- **Matrix:** Exposed pass; Executed pass (placement persisted); Effective pass (factor changes
  flower/crop yield potential); no caller-forged hive count.

## Stage 3: Partner enterprise work

- **Verified:** crop work orders (`plant_field`, `harvest_field`, spray/irrigate) run through
  `runScheduler` (`src/farmbench/engine/scheduler/index.ts`); shared capacity is
  `capacityResourcesForState` (`src/farmbench/engine/scheduler/capacity.ts`); bees chores are
  capacity-bounded (`registry-livestock-bees.ts:100`).
- **Not verified:** whether one enterprise can starve the other of crew hours in a fixed-seed run.
- **Matrix:** Executed pass (source); contention not runtime-probed.

## Stage 4: Return flow (honey)

- **Verified:** `harvestApiaryHoney` mints an integer-lb `honey_extracted` lot with grade and
  capacity gates (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:194-368`);
  `honeyGrade` is derived (`src/farmbench/engine/apiary-quality.ts:128`); sale-side hold is shared
  (`registry-apiary-harvest.ts:36-59`); `sellLivestockProduct` settles the lot.
- **Matrix:** Executed pass; Effective pass; Settled pass (source).

## Stage 5: Work-order interaction

- **Verified:** scheduler owners `runScheduler`, `capacityResourcesForState`,
  `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts`) and
  `schedulerToolEntries` exist as named in the prompt.
- **Not verified:** preemption/pause/resume behavior across the two domains.
- **Matrix:** Exposed pass; Executed partial.

## Stage 6: Sales

- **Verified:** honey sells through the livestock-product outlet with the shared hold; crop lots sell
  through `sellSpotLot` (`src/farmbench/engine/markets.ts`); `consumeInventoryQuantity`
  (`src/farmbench/engine/storage-logistics.ts`) is the shared lot consumer.
- **Matrix:** Executed pass (source); parity partially traced.

## Stage 7: Profit, invariants, repeatability

- **Verified:** combined NAV is `scoreFarmRun` (`src/farmbench/engine/scoring.ts`); invariants run
  after every mutating tool (`src/farmbench/runner/dispatcher.ts:1534-1551`).
- **Gap:** the forage head-day budget alert uses species-default winter rations, not the herd's
  persisted ration/consumption (INT-01).
- **Economic result:** not established - no fixed-seed run.
