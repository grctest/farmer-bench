# Stage 7 — Profit (v4)

**Intended behavior (lat.md).** A fixed-seed season should reward screening and punish feeding hazards through health and survival (`lat.md/scoring.md`, `lat.md/agent-readiness.md`).

**Works now.** Hazard health/mortality effects now exist in the tick (`src/farmbench/engine/livestock-tick.ts:910-911,1013,1035`), and the published baseline improved from v3: seed 1 `profitCents: -478835, profitable: false`, seeds 2/3 `+945707` / `+1469650` (`docs/reference/scripted-year-baseline.json`); the floor of 1 cent is enforced (`scripts/check-reference-year.ts:13`).

**Broken / missing.** No feed-safety/hazard NAV bucket or `get_profit_levers` signal (FH-4), no health term in mortality (FH-5), no quarantine action (FH-6), and no pre-feed assay (FH-1/7). A 365-day screen-vs-hazard NAV comparison was **not re-executed** in v4; the v3 perverse result is not re-confirmed numerically. Seed 1 still misses the floor (FH-8).

**Exact fixes.** Calibrate fixed costs/yields from external data, add hazard/health settlement effects and a feed-safety lever, then re-run the screen-vs-hazard A/B. Do not patch with arbitrary constants.
