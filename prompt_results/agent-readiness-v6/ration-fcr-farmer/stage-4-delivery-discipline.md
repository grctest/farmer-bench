# Stage 4 - Delivery discipline

Feed integer kilograms from a real lot; trace share allocation, hunger/thirst tiers, bunk discount,
sorting waste and switch penalties through Night.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `manage_livestock action=feed` (`src/farmbench/tools/livestock/registry-livestock.ts:506`). |
| Reachable | Pass | Requires a kg ration lot; rejects unknown/unbacked lots (`:536-556`). |
| Executed | Pass | Integer-safe per-lot debit shares, primary lot carries the remainder (`:823-869`). |
| Effective | Pass | `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `conditionDrift`, `dailyMortality` called from `updateLivestock` / `createLivestockSystem` (`src/farmbench/engine/livestock-reserves.ts`). |
| Observable | Pass | Sorting-waste and bunk notices (`livestock-husbandry.ts:530`); `hunger/thirst` tiers surfaced by `get_herd_status`. |
| Settled | Pass | Inventory quantity and value reduced together (`registry-livestock.ts:889-893`). |
| Repeatable | Partial | A repeated feed call is not idempotent by lot; only the 12-task/service caps and inventory bound repeats (RF-49-A for transition). |

## Trace

- Tool/schema: `quantityKg`, `inventoryLotId`, `components`, `bunkCmPerHead`, `transitionDays`,
  `moldRisk` (`src/farmbench/tools/livestock/livestock.ts:91`).
- Handler: `feedLivestock` (`registry-livestock.ts:506`).
- Engine mutation: reserves, feed quality, `feedLot`, inventory (`:915-975`).
- Scheduler/Night caller: `advanceHerdForTick` consumes reserves and ration discipline
  (`src/farmbench/engine/livestock-tick.ts`; `livestock-husbandry.ts:288-380`).
- Persisted state/invariants: feed seam (`invariants-foundation.ts:182-193`).
- Observation/alert: notices + herd alerts.
- Ledger/NAV: hazard/copper ledger when applicable.
- Source symbols: `allocateSequentialShares` `src/farmbench/engine/livestock-reserves.ts`,
  `rationSwitchPenalty` `src/farmbench/engine/livestock-ration.ts:460`.
- Evidence class: source-verified.

## Notes

RF-01 is resolved: `feedLivestock` debits each `consumedComponents` lot with integer shares and
rejects short lots (`registry-livestock.ts:834-868`). A failed call returns `state` unchanged
before any inventory mutation, so partial debit does not occur on rejection.

## Finding

- **RF-49-A (Medium)** - `transitionDays` only toggles the acidosis clock; there is no seven-day
  ramp.
