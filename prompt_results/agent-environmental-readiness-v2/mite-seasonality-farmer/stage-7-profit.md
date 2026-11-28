# Stage 7 — Profit (mite seasonality)

**Intent.** A fixed-seed 365-day year should reward seasonal mite timing and punish neglect/mistimed treatment.

**Source-verified [S].** Profit is affected by mite-driven health/honey loss (`bees.ts:325`, `:1090-1115`), winter loss (`bees.ts:1388`) and condemned-lot sale blocking (`registry-apiary-harvest.ts:36`). `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) has no mite lens.

**Committed artifact [C].** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`.

**Findings.**
- **High (F39-01) [S]/[C]** — no published fixed-seed proof that seasonal treatment beats neglect; no mite lens. **Fix:** add a careful/control `mite_seasonality` season with profit, mite and condemnation deltas.
- **Medium (F39-02)/(F39-03) [S]/[R]** — season-blind alerts and split perception weaken the agent's ability to time treatment profitably. **Fix:** see F39-02/F39-03.

**Resolved:** mites are live and consequential — gap is proof-of-profit and perception fidelity, not dead mechanics.
