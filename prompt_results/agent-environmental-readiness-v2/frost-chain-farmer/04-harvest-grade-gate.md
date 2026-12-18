# Stage 4 - Harvest-grade gate

Lens: does frost before harvest downgrade grade and price through a real gate
at settlement? Evidence is **source-verified**; no runtime probe.

## What works

- `src/farmbench/engine/weather.ts#frostHarvestGate` (lines 1471-1522) reads
  the single hardiness table, treats a forecast at or below hardiness as gated,
  requires an explicit override, and returns a bounded `qualityRisk`
  (0.4 severe / 0.15 near-threshold, severity relative to the crop threshold).
- The harvest work-order tools call it for whole-field harvest
  (`tools/registry-work-order-harvest.ts` lines 533-565) and for multi-crop
  harvests (lines 874-912), passing `frostBufferC(field)` at both sites (lines
  539, 878). `registry-work-orders.ts` lines 1080-1105 adds the advice-read
  gate. Without an override the tool returns `FROST_RISK` with the forecast,
  quality risk and warnings.
- The override is persisted on the work order (`frostOverride: true`,
  `frostQualityRisk`) and reaches **settlement**: `crop-completion-harvest.ts`
  clamps it to 0.5 and multiplies the harvest value factor (lines 1317-1321,
  1374), so an overridden harvest really is docked rather than just warned.
- The info-advice `frost` topic exposes the same verdict
  (`registry/info-advice.ts` lines 136-161).

## Gaps for an agent

- **The field-level wrapper is dead and pure block harvests are ungated.**
  `water-operations.ts#frostHarvestGateForField` (line 810) has no caller
  anywhere, and `harvest_perennial_block` does not consult any frost gate, so
  the perennial-block fallback it implements never runs. `lat.md/weather.md`
  line 27 describes the wrapper as the delegated gate, which the code does not
  support. (Medium - M2)
- **Corn, soybean and sorghum never reach the gate** because they are not in
  the hardiness table. (High - N1)
- **The gate prices regional temperature**, not the field frost floor, so a
  frost-pocket field can be harvested under a green gate. (Medium - N3)
- The info-advice read does not pass the field buffer, so its verdict can
  differ from the harvest tool's on a protected field. (Low)

## Verdict

**Reachable and functional on the annual harvest path**, with real settlement
teeth; the block path and three major crops are not covered.
