# Stage 06 — Yield effect and uniformity

**Gate bottom line:** PASS with advisory duplicates.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `inspect_pivot` (`tools/registry/field-work.ts:233`) and `manage_water_ops action=pivot` (`tools/registry/water-operations.ts:127-141`) are single registrations for inspection and service.
- **Reachable** — `inspect_pivot` validates uniformity 0..100 and can meter a reading (`field-work.ts:246-263`); `servicePivot` requires cash and a non-100% pivot (`water-operations.ts:511-515`).
- **Executed** — `pivotUniformityFactor` returns 1 at ≥85%, else `max(0.5, 0.55+pct/200)` with `clogged` below 70% (`water-rights.ts:601-619`); `walkPivotInspection` publishes the missed share (`:622-642`).
- **Effective** — Settlement multiplies `stageWeight × uniformityFactor × setbackEfficacy` (`water-rights.ts:1198-1214`) and writes `PIVOT_UNIFORMITY` notice (`:1305-1322`); `servicePivot` raises uniformity by 8 pp for 6,000¢ (`water-operations.ts:504-538`).
- **Effective (zones)** — `settleVariableIrrigation` applies 0.5..1.5 per-zone factors once (`variable-irrigation.ts:99-134`), and `applyIrrigateCompletion` writes per-zone `soilWaterMm` (`water-rights.ts:1271-1303`).
- **Observable** — Live water stress is `soil.ts#waterStress:620`, read by agronomy/automation/observability; `yield.ts#waterStressFactor:89` is an unused alias — WF-06.
- **Repeatable** — `timing-curves.ts#lodgingLossFactor:694` remains advisory-only (WF-07); no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Uniformity formula and clog threshold | `water-rights.ts#pivotUniformityFactor:601-619` | source-verified | PASS |
| Uniformity notice and soil effect | `water-rights.ts:1198-1214,1305-1322` | source-verified | PASS |
| VRI per-zone settlement writes zone water | `variable-irrigation.ts#settleVariableIrrigation:99-134` | source-verified | PASS |
| Live stress is soil.ts, not yield.ts | `soil.ts#waterStress:620 vs yield.ts:89,175` | source-verified | PASS with duplicate alias — WF-06 |
| lodgingLossFactor advisory only | `timing-curves.ts:694; validity/metamorphic.ts:120` | source-verified | PASS — WF-07 |

## Findings raised in this stage

- **WF-06 (Low)** — `yield.ts#waterStressFactor` remains a duplicate advisory alias with no production caller See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-07 (Low)** — `timing-curves.ts#lodgingLossFactor` is still advisory-only See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
