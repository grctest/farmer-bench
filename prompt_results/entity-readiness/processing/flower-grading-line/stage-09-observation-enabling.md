# Stage 9 — Observation and enabling tool

## Question

Does `buildObservation` report line capacity, current batch, grade counts, shelf life,
holding conditions and the next enabling tool, and do downstream florist sale tools
require/detect a graded or packed batch rather than accept raw cut bunches?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Observation seam | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | `valueAdded` only when `extendedSystems.valueAdded` exists; `flowerCooler` list; `flowerEnterprise` view |
| Value-added view | `observe-alerts.ts#valueAddedObservation` (`:2619`) | source-verified | lines (kind, label, capacity, used/remaining kg, yield, shelf life, price, labour/energy), batches (id, day, shelf life, days-to-expiry, output lot quantity/value/grade) |
| Flower cooler view | `observe.ts:5554` (`flowerCooler`) | source-verified | capacityBunches, heldBunches, remainingBunches, holdingTempC, holdingRhPct, condition, failed, `enablingTool` |
| Bench status | `get_postharvest_status` (`tools/registry/crop-animal-expansion.ts:140`) | source-verified | lines, profiles, capacity remaining, graded lots (age, shelf life, enabling tool) |
| Value-added status | `get_value_added_status` (`tools/registry/value-added-processing.ts:193`) | source-verified | finished lots with flower grade, vase life, turgor, damage, enabling tool |
| Alerts | `observe-alerts.ts#valueAddedAlerts` (`:2534`, `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7`) | source-verified | spoilage + pending expiry, `enablingTool: 'sell_direct'` / `'get_value_added_status'` |
| Grade-count readout | `valueAddedObservation` / `get_value_added_status` | source-verified | no per-grade histogram (FG-08) |
| Enabling tool on line | `availableToolsForState` (`tools/registry.ts`) | source-verified | `process_harvest_lot`/`build_postharvest_line` are always offered in M/A/E; no predicate ties them to raw flower stock or to a downstream sale |
| Sale requires grading | `sell_direct` (`market-channels.ts:499`) | source-verified | **no** — a raw flower lot picked at harvest and sold at `florist_direct` passes `gradeAccepted`; grading is not gated (FG-05) |
| Flower sale cooling gate | `flowerLotCoolingGate` (`infrastructure-assets.ts:517`) | source-verified | an unheld flower lot is refused (`COOLING_REQUIRED`), so cooling is the one real precondition |

## Trace

- The observation exposes enough to see a flower cooler's capacity and holding state, the
  bench's capacity, a graded lot's grade/shelf life, and the next enabling tool for sale
  (`sell_direct`) — but it does not count grades, does not drive the agent to the bench, and
  nothing forces a raw bunch through the bench before a florist sale.
- `get_postharvest_status` names `dispose_expired_finished_good` for spoiled graded lots and
  `sell_direct` otherwise.

## Status

- **Outcome: partially functional** — observation covers capacity/batch/shelf life/holding
  conditions and a next enabling tool to sell; it lacks a grade histogram (FG-08) and the
  bench gates no sale (FG-05).
- Evidence class: `source-verified` only; runtime unprobed.

