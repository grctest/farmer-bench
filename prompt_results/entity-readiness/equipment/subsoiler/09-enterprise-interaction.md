# Stage 9: Interaction with the crop enterprise it serves

**Stage verdict: Partially functional** — the subsoil→field→crop loop is real, but worn-implement relief is a no-op (SUB-CONDITION-RELIEF). Evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `start_work_order` with `deep_till` settings; `get_field_status` reads soil state |
| Reachable | PASS | eligible field, tractor, operator and settings required |
| Executed | PASS | completion routes through `applyFieldOperationCompletion` |
| Effective | PARTIAL | compaction/rooting/drainage change and feed harvest; condition does not modulate relief |
| Observable and recoverable | PASS | `deepCompaction`, `rootingDepthCm` and compaction-carryover alerts disclosed |
| Settled and durable | PASS | field state persisted; harvest grading consumes it |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run executed |

## Trace

A `till` order with validated `deep_till` effectData is advanced by `scheduler/index.ts`, which calls `applyFieldOperationCompletion` (`engine/crop-operations.ts:1596`) on completion. That function stamps `deepCompaction` and `rootingDepthCm` on the field (lines 1940–1951, persisted at 1980 and 2025–2026), alongside surface `compaction`, residue, weed seedbank and phosphorus stratification. The values are not record-only: `engine/soil-grading.ts#soilGradingQualityFactor` (lines 523–548) reads `field.deepCompaction` and `field.rootingDepthCm` to compute `rootingFactor = 1 − deepCompaction × 0.08 + (rootingDepthCm − 60) × 0.0005`, bounded to 0.85–1.05, inside the yield multiplier; `crop-completion-harvest.ts:918` consumes that factor at harvest settlement, so a subsequent crop sees the water/nutrient-uptake benefit. `observe-alerts.ts#deepCompactionCarryoverAlerts` surfaces carryover with an enabling tool.

No-till is enforced: `registry-work-orders.ts:967` refuses `till` on a `no_till`/`strip_till` field with `TILLAGE_SYSTEM_CONFLICT` before any order is appended. High fuel is charged against the benefit via `workOrderFuelBurnL × tillagePolicyFor(field).fuelMultiplier` (scheduler/index.ts:2549–2577). `tillagePolicyFor(field)` also shapes surface compaction retention and residue, so the policy is a live consumer of the pass.

**Gap (SUB-CONDITION-RELIEF).** `deepCompaction` and `rootingDepthCm` depend only on `deepReach × spacingFactor`; the `conditionFactor` computed at line 1879 is never applied to them. A subsoiler at condition 45 therefore relieves deep compaction exactly like a fresh one while taking longer to do so — a rip that "changes real soil" but whose agronomic magnitude ignores implement wear. See [findings-and-fixes.md](../findings-and-fixes.md).

## Entity-specific checks

- A `till_soil` (shallow) pass produces `deepReach = 0`, leaves `deepCompaction` essentially at its prior value and cannot raise `rootingDepthCm` beyond 60 cm — so a labelled shallow pass does not claim deep relief.
- `drainage`: deep ripping and tile drainage are separate seams (`tile-drainage.ts`); the prompt's "drainage" expectation is met indirectly through rooting/compaction yield factors, not by a dedicated subsoiler drainage write.

## Findings

- [SUB-CONDITION-RELIEF](../findings-and-fixes.md) — High, open.

Back to the [pack index](../README.md).
