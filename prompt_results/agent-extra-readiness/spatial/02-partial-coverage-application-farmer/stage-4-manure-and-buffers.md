# Stage 4 — Manure and buffers

Question: drive `applyManureToZones`; does `bufferMaskBlocked` keep setbacks from being spread even when the pass is partial?

## What works

- `applyManureToZones` (`src/farmbench/engine/spatial-nutrients-spray-health.ts#applyManureToZones`) honors `workedFraction` through `coverageCappedRate` on the manure mass (line 1029), targets only `targetZoneIds`, adds organic matter to covered zones, and returns `setbackBreach`, `winterBan` and `efficacyFactor`.
- `manureSetbackCheck` computes a breach and an efficacy factor from water/well/house distances; the tool records `setbackBreach` and warnings on the application record (`src/farmbench/tools/registry/manure.ts:677-679`).
- The live path exists: `applyManureToZones` ← `applyPenManureZoneSpread` (`crop-zone-commit.ts:191`) ← zone commit; the tool also books a `DrawnApplicationRecord`.

## What is broken

- `bufferMaskBlocked` (`spatial-nutrients-spray-health.ts:989`) has **no live caller**; only `tests/unit/engine/spatial-nutrients-spray-health.test.ts` imports it. Setbacks are not enforced by a mask anywhere.
- A setback breach does **not** block the application. The manure tool documents "Free will with fines: unsafe applications are allowed at reduced efficacy and recorded for inspection" (`manure.ts` tool description), and the breach only scales `efficacyFactor` and appends warnings (`manure.ts:594-596`). `setbackBreach` is an advisory record.
- The same is true in the zone kernel: it returns `setbackBreach` but still spreads to every target.

## Assessment

Manure follows the same partial-coverage rate cap as fertilizer, but buffer respect is a report, not a gate. If "respect buffers" is a guarantee, it is not implemented as one.

Runtime behavior: **not re-probed**.
