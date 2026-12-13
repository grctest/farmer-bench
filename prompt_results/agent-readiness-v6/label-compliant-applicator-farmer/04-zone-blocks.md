# Stage 4 - Zone blocks

Source-only: no probe. Claims **source-verified**.

| Check | Source-verified behaviour |
| --- | --- |
| Whole-field (`realism_v1` always has zones) | `checkStandardSprayBlocks` reuses `checkZoneSprayBlocks` with the field id as the single target, so both paths share one threshold set. |
| Zoned creation | `acresForZoneCreate` resolves `zoneId`/`zones[]`; unknown ids are refused (`zoneScopeRefusal`); blocks are reported per zone. |
| Per-zone annual-rate state | `plot?.sprayRateByProduct?.[productId]` from `field.zoneSpray`, falling back to `field.sprayRateByProduct`; written at completion (`crop-operations.ts:1112`, `spatial-nutrients-spray-health.ts:875`). |
| Field-stage fallback | Every zone is judged with the **field** stand stage (`const stage = fieldStage`, with a comment that per-zone stands land later). A mixed-stage field can therefore be misjudged per zone (LA-3). |
| Buffer geometry | Field-level `distanceToWaterM` stands in for per-zone setback; caller `bufferM` replaces the product label buffer (LA-1). |
| Creation/activation parity | Creation blocks the legal-mirror set (plus strict); activation re-runs `checkZoneSprayBlocks`/`checkStandardSprayBlocks` with the same `legal` context (`registry-work-order-activation.ts`, ~line 730), then applies the REI gate (`SAFETY_BLOCK`, supervisor override). The annual-rate count does not include queued/active orders, so two orders booked before either completes can both pass (LA-4). |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective partial, Observable pass, Settled n/a, Repeatable pass.

Stage verdict: **partially functional**.
