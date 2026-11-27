# Stage 1 — Tool exposure

**Claim under test:** are the imagery order and prescription tools registered, routed and callable from a fixed-seed run?

**Source-verified.** `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` (line 22) declares `order_imagery` (line 26), `apply_imagery_prescription` (line 57) and `get_imagery_status` (line 75). The entry set reaches `TOOL_REGISTRY` via `src/farmbench/tools/registry.ts`, and calls are gated by `src/farmbench/runner/dispatcher.ts#invokeTool`/`#invokeToolCore`. `get_imagery_status` reads `imageryAlerts(state).length` as `stale` (registry/imagery.ts line 97), so the stale count is available on the public tool surface.

**Runtime-probed.** The fixed-seed probe built observations with imagery orders present and confirmed `imageryAlerts` entries appear in `Observation.alerts` under id `imagery:<orderId>`. No `invokeTool` round was executed; tool registration/routing is **source-verified only**.

**Verdict:** PASS on registration; dispatcher call NOT PROBED.
