# Stage 3 — Acceptance (rotation planner, v4)

Acceptance logic is rich but advisory and unreadable through the public surface.

**Works.** `rotationAcceptance` (`src/farmbench/engine/field-history.ts:66-113`) computes `yearsSince`, `requiredIntervalYears`, `consecutiveYears`, penalty factors and reasons using `ROTATION_INTERVAL_YEARS`.

**Still broken.** It always returns `accepted: true` (`:110`) by documented free-will design (F-09), and no tool surfaces the result (F-03). Tight corn still carries a quality penalty, but the agent cannot see acceptance or the interval before planting. **Fix.** Add `get_field_rotation` and an optional `strictRotation` flag on `plant_field` if a real gate is wanted; otherwise document acceptance as advisory.
