# Stage 7 — Profit (v4)

**Intended behavior (lat.md).** A fixed-seed season should reward balanced minerals and punish both deficiency and copper excess through condition and blocked sales (`lat.md/scoring.md`, `lat.md/agent-readiness.md`).

**Works now.** The published baseline improved from v3: seed 1 `profitCents: -478835, profitable: false`, seeds 2/3 `+945707` / `+1469650` (`docs/reference/scripted-year-baseline.json`); the floor of 1 cent is enforced (`scripts/check-reference-year.ts:13`). Deficiency and hazard now carry real health/mortality consequences (`livestock-tick.ts:942-944,1013,1033,895-923`), so the mechanics are no longer purely cosmetic.

**Broken / missing.** There is no calibrated mineral-economics payoff or spend-vs-gain readout (MC-02), no observation signal (MC-04), and the feed-path copper loophole (MC-06) lets an agent avoid withdrawal. Copper constants are provisional (`src/farmbench/engine/livestock-nutrition.ts:43-72`). A 365-day mineral-discipline A/B was **not re-executed** in v4.

**Exact fixes.** Treat year-level profitability and copper constants as external calibration items, publish `provisional: true` in risk results, and re-run the A/B only after MC-02/04/06 close.
