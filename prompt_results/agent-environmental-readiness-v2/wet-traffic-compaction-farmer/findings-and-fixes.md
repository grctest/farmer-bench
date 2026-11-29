# Findings and fixes — wet-traffic-compaction farmer (re-run against current source)

Severity-ranked at working tree `b170effb`. A finding is open only if it still reproduces against current source; resolved prior items are in the table at the bottom. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

**Verdict:** Compaction is a persisted dynamic state with live writers and a live settlement reader; the suspected dead helper is resolved. 2 open findings (1 medium, 1 low): the operation-time wetness input is static while harvest uses dynamic WFPS, and no paired lens.

## Open findings (2)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| M1 | **MEDIUM** | Operation-time compaction uplift uses static saturation, not live water-filled pore space | [source-verified] + [runtime-probed] | `engine/crop-operations.ts:1341-1352; engine/crop-completion.ts:1024-1043; engine/soil-grading.ts:93-118,440-447` |
| L2 | **LOW** | No paired wet-traffic counterfactual lens | [source-verified] | `runner/lifecycle-drivers-environmental.ts; docs/reference/scripted-year-baseline.json` |

### M1 — MEDIUM — Operation-time compaction uplift uses static saturation, not live water-filled pore space

Both the till writer (`crop-operations.ts:1345-1348`) and the planting writer (`crop-completion.ts:1026,1043`) pass `saturation: field.soil.saturation`. `compactionUplift` treats wetness as `waterFilledPoreSpace ?? saturation` and only takes the wet branch above 0.85. Catalog saturation values are 0.24-0.51, so the dry branch applies even on a rain-soaked field at field capacity; harvest grading (`crop-completion-harvest.ts:651`) instead uses `dynamicWaterFilledPoreSpace(field.soil)`. Probe with saturation 0.4 and a 12,000 kg implement: uplift 0.04 at water 30/120/300 mm and 0.14 only at 400 mm when WFPS is supplied dynamically.

**Fix:** Pass `waterFilledPoreSpace(field.soil)` (or the shared `waterFilledPoreSpace` helper) from completion context into both writers, keep `saturation` as fallback, and price `trafficOverride` forced passes with the same wet uplift.

### L2 — LOW — No paired wet-traffic counterfactual lens

No `wet-traffic-compaction-farmer` lens is registered in the environmental lifecycle drivers or baseline JSON, so the season cash penalty of wet-window traffic versus lane/relief discipline is unproven.

**Fix:** Add a paired lens on yield/NAV comparing controlled-traffic and dry-window operations against forced wet passes with the same seed.

## Previously reported / suspected — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| Suspected dead/advisory seam: published compaction helper with no live operation caller | RESOLVED — `compactionUplift` is called at `crop-operations.ts:1345` (till) and `crop-completion.ts:1026` (plant), both persisting `field.compaction`/`deepCompaction`. | [source-verified] |
| Suspected yield factor reading a different value from the traffic writer | RESOLVED — `soilGradingQualityFactor:437-462` calls `compactionYieldFactor(compaction)` on the persisted value and is called at `crop-completion-harvest.ts:619`. | [source-verified] |
| Trafficability gate and disclosure | WORKING — `field-work.ts:157-160` passes `field.trafficable` to `assessWorkWindow`; `observe-views.ts:1415-1422` exposes compaction/deepCompaction/rootingDepthCm and WFPS at `:1518`. | [source-verified] |

## Working mechanics (no fix needed)

- `compactionUplift:93-119` bounds weight at 20,000 kg, wetness at >0.85, halves for a `trafficLaneId` and caps uplift at 0.25; probe (12 t, 180 kPa, static 0.9) = 0.1764, dry = 0.0491. [runtime-probed]
- `compactionYieldFactor:125-130` = `max(0.75, 1 - compaction*0.6)`; probe 0/0.5/1 -> 1/0.75/0.75. [runtime-probed]
- Tillage relief: `crop-operations.ts:1409-1467` uses `compactionRetention` (worn implement retains more), `depthFactor` and `deepRelief`; deep ripping writes `deepCompaction` and `rootingDepthCm` (`:1451-1462`).
- `work-windows.ts:123-200` closes harvest/outdoor on `TRAFFICABILITY` with `enablingTool:'install_tile'`; `field-work.ts:157` allows `trafficOverride:true` with extra mud wear/fuel. `agronomy.ts:943` recomputes trafficability each Night with tile-drainage reopening.
