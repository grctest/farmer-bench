# Stage 2 — Right acquisition and cost (water right)

Verdict: **Partially functional** [source-verified].

- Price = `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000`, handler-derived from the catalog source and field acres; cash posts once; caller overrides are refused/echoed.
- **Gap WATER-B (Medium)**: re-purchase replaces the right and sets `usedMl: 0` (prompt WRA-02).
- Trace: `water-rights.ts#acquireWaterRight` (236-288), `tools/registry/water.ts`.
