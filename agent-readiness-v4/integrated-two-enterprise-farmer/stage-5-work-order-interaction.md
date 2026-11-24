# Stage 5 — Work-order interaction

**Current state: mostly works; one lag and two small drifts.**

Plant/harvest orders are tagged with `domain`/`enterpriseId` and round-robined across enterprises within a priority band; `get_action_capacity` reflects live fleet/headcount; carry-over rebuilds from `working` so automation survives; `autoResumePlan` decisions are now **applied** (`src/farmbench/engine/scheduler/index.ts:1422-1427`, IE-17 FIXED).

**Still open:** (1) IE-10 — `field.trafficable` is written by agronomy (index 4) but read by the scheduler (index 3) in `CANONICAL_SYSTEM_ORDER` (`src/farmbench/engine/tick.ts:26-35`), so it is one tick stale; (2) livestock chores bypass work orders (IE-4); (3) full invariant validation is night-only by default (`src/farmbench/engine/facade.ts:289`, IE-18). Source-verified, runtime not re-probed.
