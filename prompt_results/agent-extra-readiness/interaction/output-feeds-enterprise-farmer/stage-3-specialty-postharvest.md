# Stage 3: Specialty post-harvest

Specialty processing must mint one sellable graded lot without duplicating the
source.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `process_harvest_lot` (tools/registry/crop-animal-expansion.ts:37, 113) |
| Reachable | Pass | Handler call at same file:113 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Graded lot minted at engine/postharvest.ts:577-609 |
| Observable | Pass | `get_value_added_status`, sale gates on graded ids |
| Settled | Pass (source) | Ledger posts labour/utilities and premium (610-633) |
| Repeatable | Pass | Daily capacity counter (490-513, 647-663) |

## Trace

- Tool/schema: `process_harvest_lot` in the crop/animal expansion registry.
- Registration/availability: domain tool entry at
  tools/registry/crop-animal-expansion.ts:37.
- Handler: calls `processHarvestLot` (same file:113).
- Engine mutation: refuses an already-worked lot (`gradedAtYearIndex`,
  `gradedShelfLifeDays`, `sourceLotId`, `processedFromLotId`) at
  engine/postharvest.ts:455-468; computes kept kg and premium (538-560); mints
  a unique graded id with a collision suffix loop (564-572); writes the graded
  lot with `sourceLotId: lot.id` (577-595); keeps a positive raw remainder or
  drops the source when fully consumed (596-609).
- Scheduler/Night caller: `advancePostharvestNight` called from the Night
  labour pass (engine/labor-system.ts:501).
- Persisted state/invariants: graded lots are checked by
  `assertHistoryAndGradedLots` (engine/state/invariants.ts:134).
- Observation/alert: shelf-life write-down and disposal alerts; graded sale
  gate (engine/value-added-processing.ts:345-371).
- Ledger/NAV: labour/utilities expense, cash credit, and premium to inventory
  against other income (engine/postharvest.ts:610-633).
- Source symbol: `processHarvestLot` in
  `src/farmbench/engine/postharvest.ts`.
- Evidence class: source-verified.

## Notes

The source and the graded lot can coexist only while the raw remainder is
positive. A second pass on the graded lot is refused by the `sourceLotId`
guard, so the same physical produce cannot compound a second premium.
