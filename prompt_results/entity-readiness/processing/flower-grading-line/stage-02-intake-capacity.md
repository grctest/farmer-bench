# Stage 2 — Intake and capacity

## Question

Does the flower bench accept only fresh bunches from `cut_flowers` / `sunflower_flowers`
within line capacity, record the source lot, stem quality and cut date, refuse wrong-crop
or over-capacity deposits, and prevent caller-forged grade/quality/quantity?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Intake entry | `process_harvest_lot` (`tools/registry/crop-animal-expansion.ts:109`) → `src/farmbench/engine/postharvest.ts#processHarvestLot` (`:508`) | source-verified | accepts `lotId`, `lineId` (no quantity/grade/price args) |
| Line lookup | `state.extendedSystems.postharvest.lines` | source-verified | `UNKNOWN_ID` when not owned |
| Broken line | `lineStructure?.condition` | source-verified | `STRUCTURE_FAILED` when condition ≤ 0 |
| Flower crop gate | `line.kind === 'flower_grading' && !flowerLot` (`:583`) | source-verified | `NON_ORNAMENTAL_LOT` for a non-flower or non-bunch lot |
| Freshness | flower `storageQuality.flowerQuality` | source-verified | no explicit vase-life/cull refusal at the bench; a stale lot whose vase life hit 0 was already downgraded to `cull` in storage but the bench still accepts it (FG-02) |
| Capacity | `POSTHARVEST_LINES.flower_grading.capacityKgPerDay = 300`; `pruneProcessedDays` / `processedKg` (`:592-608`) | source-verified | remaining kg = `capacity × condition/100 − processed[lineId]`; `CAPACITY_EXCEEDED` when 0; partial pass consumes `min(lotKg, remaining)` and leaves the remainder alive |
| Bunch conversion | `lotQuantityKg` / `kgToLotUnit` (`:225`, `:268`) | source-verified | `bunch` ↔ kg via `FLOWER_NET_WEIGHT_LB_PER_BUNCH` (0.8 / 1.2 lb); integer bunches (`floor`) |
| Source provenance | `GradedLotState.sourceLotId`; copied `storageQuality` | source-verified | records `sourceLotId` and copies persisted `flowerQuality` onto the output lot; **does not** stamp an explicit cut date or a standalone stem-quality field (FG-09) |
| Re-grading guard | `alreadyWorked` (`:567`) | source-verified | a `-GRADED` lot cannot pass through the bench again (`ALREADY_GRADED`) |
| Lien / crop-share | `lienSaleStatusForLot`, `cropShareReservedQuantity` | source-verified | refuses pledged/reserved lots before mutation |
| Caller forgery | handler reads `lotId`/`lineId` only | source-verified | no caller grade, quality or quantity argument is read; `ignoredArgs` not even echoed on this tool |

## Trace

- **Scheduler**: synchronous tool call; no work order or crew binding (a flower cutter
  crew is only bound at the harvest cut, not at the bench).
- **Capacity boundary**: `processedKg` day key `yearIndex:day`, pruned to 3 retained keys
  by `pruneProcessedDays`, so the daily cap cannot be overrun or rolled into another day.
- **Refusals are non-destructive**: every failure returns before `consumeInventoryQuantity`
  / ledger posting.

## Status

- **Outcome: partially functional** — crop/unit/capacity/intake guards are sound; the bench
  lacks a cull/freshness refusal (FG-02) and explicit cut-date/stem-quality provenance (FG-09).
- Evidence class: `source-verified` only; runtime unprobed.

