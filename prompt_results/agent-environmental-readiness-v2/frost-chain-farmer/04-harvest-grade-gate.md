# Stage 4 - Harvest-grade gate

## What works (source-verified)

- `src/farmbench/engine/weather.ts#frostHarvestGate` requires an explicit
  override for frost-sensitive harvests and persists accepted quality risk on
  the work order's `WorkOrderEffectData` for settlement
  (`lat.md/crop-operations.md#Harvest losses and field history`).
- Harvest work-order tools call it (`src/farmbench/tools/registry-work-order-harvest.ts`
  lines 533/874, `registry-work-orders.ts` line 681), and the info-advice read
  exposes it (line 140).
- `assertFrostHarvestGateParity` pins the field wrapper against the engine gate.

## Gaps for an agent

- **The field-level wrapper has no production caller.**
  `src/farmbench/engine/water-operations.ts#frostHarvestFieldGate`ForField`
  (line 777) is called only by `assertFrostHarvestGateParity` in tests; the live
  path calls the generic `frostHarvestGate`. That is acceptable if the generic
  gate is complete, but the perennial-block fallback documented for
  `frostHarvestGateForField` (crop id from a block when no annual stand exists)
  is then not reached in production (Medium; the prompt's caveat).
- The gate returns a quality-risk acknowledgement, not a projected grade loss,
  so the override is under-priced (Low).

## Fix

Either route the harvest call sites through `frostHarvestGateForField` (so the
perennial block fallback applies) or delete the wrapper and move its block
fallback into `frostHarvestGate`.

## Verdict

**Reachable and functional** through the generic gate; the field wrapper is
dead.
