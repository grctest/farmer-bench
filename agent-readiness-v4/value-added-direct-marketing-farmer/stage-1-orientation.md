# Stage 1 — Orientation (v4)

**Works.** `get_value_added_status`, `get_postharvest_status`, `get_profit_levers`, `get_upcoming_obligations` are registered and reachable (light probe confirmed `get_value_added_status: true`). Fallback schemas expose real arguments (`src/farmbench/tools/input-schema-fallbacks.json` includes `get_value_added_status: ["action","lineId","batchId"]`, F-09 FIXED). Value-added state is projected into `Observation.valueAdded` with a spoilage alert (`src/farmbench/engine/observe-alerts.ts:980-983`) and levers (`src/farmbench/engine/profit-opportunities.ts:24-30`).

**Residual.** Lever `requires` strings are generic about raw-lot prerequisites. Fix by naming the raw-lot prerequisite in each lever; no source-verified blocker here.
