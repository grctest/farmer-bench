# Stage 3 — Hand-off

**Question.** Does `useTransplantBatch` consume one plug batch once and set the field population from
the persisted factor?

**Intended behavior (docs).** `lat.md/crops.md#Tillage strategy and field plans` says the batch is
consumed only after a planting order binds, a bound order retains a snapshot and record-cap slot,
and cancellation before planting restores the same batch. `lat.md/crops.md#Greenhouse climate and
IPM` says consumed markers are cleared at whole-field planting and partial zoned completion keeps the
batch because planted zones cannot be undone.

## What works (source-verified)

- **Bind-before-consume is enforced.** `src/farmbench/tools/registry/crop-animal-expansion.ts#plant_transplants`
  (lines 939–1010) first calls `createPlantingWorkOrder`; a `QUEUED` result returns
  `PLANTING_NOT_BOUND` (`enablingTool: get_action_capacity`) without consuming anything, and only
  `active`/`reserved` orders proceed. `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`
  routes fields with zones to `createZonedPlantingWorkOrder` (lines 826–840), which is the default for
  opening fields (`src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField`, lines 731–747).
- **One-shot consumption with real state mutation.** `src/farmbench/engine/transplants.ts#useTransplantBatch`
  (lines 440–514) rejects unknown id, not-ready (`TRANSPLANT_NOT_READY`, enabling
  `manage_greenhouse action=climate`), expired (`TRANSPLANT_EXPIRED`, enabling `raise_transplants`),
  unknown field and occupied field. On success it filters the batch out of
  `extendedSystems.transplants.batches` and writes `transplantBonusPct` plus (when cold or unhealthy)
  `transplantHealthPct` onto the destination field. `raiseTransplants` uses
  `#nextSequenceAfter`, so consumed ids are never recycled.
- **Cost is real, the hand-off itself is free.** Raising the batch debits `seed` and credits `cash`
  via `postLedgerEntry`; `useTransplantBatch` returns `costCents: 0` and charges no second seed lot —
  matching the doc's "no second seed lot is charged".
- **Abandoned hand-off is reversible.** `#restoreTransplantBatchAfterAbandonedPlanting`
  (lines 118–163) checks the `plant_crop` effect snapshot, verifies no stand was planted in the field
  or targeted zones, re-adds the exact batch and calls `#clearTransplantFieldMarkers`. It is wired
  from `src/farmbench/tools/registry/scheduler.ts:534`.
- **The tool result is explicit.** `plant_transplants` returns `seedSource: 'transplant_batch'`,
  `workOrderId`/`workOrderStatus`, `healthPct`, `establishmentFactorPct` and
  `establishmentBonusPct`, plus the crop profiles — so the agent can see what was banked.
- **Zoned hand-off forwards both inputs.** For a zoned field the tool stamps `transplantHealthFactor`
  and `transplantBonusPct` onto `order.effectData` and then clears the field markers
  (`crop-animal-expansion.ts:1022–1051`), so settlement reads the snapshot carried by the order.

## What is broken or missing for an AI agent

- **Zoned bonus is 100× too small (High — see F1 in `findings-and-fixes.md`).** The tool stamps
  `transplantBonusPct` as a *fraction* (e.g. `0.02`, taken from the field marker), but
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (lines 850–858) consumes it as a
  *percentage*: `effectiveSeedQuality = seedQuality * (1 + transplantBonusPct / 100)` →
  `1.0002`, not `1.02`. The whole-field path uses
  `src/farmbench/engine/yield.ts#establishmentBonusPct` with the same fraction and produces a real
  2% bonus. Since default fields are zoned, the banked bonus is effectively nil on the main path.
- **Cold barely reaches the banked bonus (F3).** `#useTransplantBatch` stores
  `Math.round(profile.establishmentBonusPct * 100 * effectiveHealthFactor) / 100`. For pumpkin
  (`0.02`) a cold factor of `0.9` gives `Math.round(1.8)/100 = 0.02` — identical to the warm value.
  The population leg carries the cold, but the "establishment bonus" leg in the lens title does not.
- **Repeat hand-off can keep a stale warm bonus (F7).** `Math.max(field.transplantBonusPct ?? 0, …)`
  means a second, cold batch handed off before the first planting settles cannot lower an already
  banked higher bonus.
- **Zero-health batch is not refused.** `#transplantHealthPopulationFactor` returns 0 for
  non-finite/negative health and `useTransplantBatch` has no `healthPct <= 0` guard, so a dead plug
  still consumes a bound work order and banks a zero population — the agent pays for the plug and
  the bound labour rather than being told to raise a new batch.

## How to fix

- `src/farmbench/engine/crop-animal-expansion.ts#plant_transplants` (line 1045) and
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (line 857): adopt one unit for
  `transplantBonusPct`. Either pass `marker * 100` at the tool boundary, or change the consumer to
  `1 + transplantBonusPct` and document the field marker as a fraction; add a whole-field/zoned
  parity assertion.
- `src/farmbench/engine/transplants.ts#useTransplantBatch`: round the stored fraction to four
  decimals, and reject `healthPct <= 0` with a named code and an enabling tool (`raise_transplants`).
- Same symbol: replace `Math.max` with "latest batch wins" (and clear the prior marker), keyed by the
  consumed batch id.
