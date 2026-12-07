# Gate 3 — Progressive and bounded

**Verdict: pass.**

Repeated and compound exposure worsens under published clamps with no instant reset.

| Field | Trace |
|---|---|
| Public tool/action and schema | campaign tool; field work orders |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/soil.ts#updateSoilWithFlux` (water clamped to `[wiltingPoint, fieldCapacity]`, drainage retention clamped 0..0.9); `src/farmbench/engine/pests.ts#advancePestPressure` (`PEST_PRESSURE_CAP_BASIS_POINTS`); `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` (clamped 0.6..1.2) |
| Scheduler/Night caller | agronomy tick |
| Persisted state | soil water, pest basis points, perennial factor inputs |
| Observation/alert | pest forecast and perennial alerts |
| Recovery action | treatment, drainage, prune |
| Buyer/disposal gate | grade/yield factor |
| Ledger/NAV settlement | integer cents at posting |
| Exact source symbol | `src/farmbench/engine/pests.ts#pestAddBasisPoints`; `src/farmbench/engine/soil.ts#updateSoilWithFlux` |
| Evidence class | source-verified |

Notes: the compound schedule applies each step against state the prior step
weakened (e.g. hail then wind), so the second hazard sees a reduced stand rather
than a reset.
