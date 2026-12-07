# Gate 3 — Progressive and bounded

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery.ts#breakdownHazard]]`, `[[src/farmbench/engine/machinery-system.ts#roadHaulBurnL]]`, `[[src/farmbench/engine/calibrated-livestock.ts#axleLimitLb]]` |
| Persisted state | truck condition, engineHours, odometerKm, fuel |
| Evidence class | source-verified |

Assessment: passes. Wear is capped per pass; road burn is linear in distance and
loads with a bounded terrain uplift; axle limits are month-based and finite.
Spring-frost restriction is a hard gate, not an unbounded penalty.
