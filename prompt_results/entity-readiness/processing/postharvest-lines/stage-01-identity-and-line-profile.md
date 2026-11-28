# Stage 1 — Identity and line profile

Verifies the four postharvest ids, their per-line capital/capacity and the published bounds.

| Claim | Evidence | Class |
|---|---|---|
| Four ids loaded | `engine/postharvest.ts#POSTHARVEST_LINES:36-92` (`wash_pack` 1.2M¢/4000kg, `hydro_cooler` 900k¢/6000kg, `forced_air_cooler` 700k¢/5000kg, `grader_sizer` 500k¢/8000kg) | source-verified |
| Record bound is 8 | `#MAX_POSTHARVEST_LINES:129`; value-added cap `#MAX_PROCESSING_LINES` is `value-added-processing.ts:277` | source-verified |
| 7-day window is processing-age, not shelf life | `#POSTHARVEST_PROCESSING_WINDOW_DAYS:136` vs `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS:154`, `#POSTHARVEST_MAX_RETAINED_DAY_KEYS:146` | source-verified |
| Line state exposed | `tools/registry/crop-animal-expansion.ts#get_postharvest_status:129-181` (lines, profiles, capacity, age) | source-verified |

**Trace:** `POSTHARVEST_LINES` → `build_postharvest_line` → `buildPostharvestLine` → `extendedSystems.postharvest.lines` → `get_postharvest_status` → `structures`/`computeNav`.
**Verdict:** PASS — identity, capital, capacity and both 7-day constants are distinct and live.
