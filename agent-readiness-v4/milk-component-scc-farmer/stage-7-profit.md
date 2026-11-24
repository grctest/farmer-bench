# Stage 7 — Profit (v4)

**Intended behavior (lat.md).** A fixed-seed 365-day year should reward component quality and punish high SCC/warm tanks through price and dumps, with a published profitability floor (`lat.md/scoring.md`, `lat.md/agent-readiness.md`).

**Works now.** Quality is priced: component multiplier, SCC adjustment, grade label and spoilage haircut all reach settlement (`src/farmbench/engine/dairy-operations.ts:487-530`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:687-728`). A floor is now enforced: `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) and `reference:check` rejects a `profitable: true` flag whose recomputed profit is below it. The published baseline improved materially from v3: seed 1 `profitCents: -478835, profitable: false`, seeds 2 and 3 `+945707` / `+1469650` (`docs/reference/scripted-year-baseline.json`).

**Broken / missing.** Seed 1 still misses the floor, so a seed-1 quality season cannot be called profitable (M10). More importantly, quality is not an agent lever (M11): `deriveMilkComponents` is deterministic (`dairy-operations.ts:450-478`), SCC only decays naturally, and the v3 season probe saw SCC 80–100 and a 3 C tank all year — the punitive mechanics never fired. A low-SCC/high-component baseline has not been shown to beat a high-SCC one. No quality-specific NAV bucket exists.

**Exact fixes (external data required).** Calibrate fixed costs, feed cost and milk price from external data, then run a seed-1 quality-differential A/B (low SCC/high components must beat high SCC) before tightening the floor. Do not patch with arbitrary constants.
