# Stage 7 — Profit (hive-siting hazards)

**Intent.** A fixed-seed 365-day year should reward careful, hazard-aware siting and punish lethal sites.

**Source-verified [S].** Profit is affected by siting-driven health/honey loss (`bees.ts:1052-1115`), relocation costs (`repositionCost`, `hiveMoveStress`), and drift poisoning (`:1021-1051`). `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) has no siting lens.

**Committed artifact [C].** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`.

**Findings.**
- **High (F41-01) [S]/[C]** — no published fixed-seed proof that hazard-aware siting beats lethal siting; no siting lens. **Fix:** add a careful/control `hive_siting` season with NAV/profit, mortality and honey deltas.
- **Medium (F41-02)/(F41-03) [S]/[R]** — placement seam drift and flat stock/water penalties weaken the siting profit signal. **Fix:** see F41-02/F41-03.

**Resolved:** siting hazards are live and consequential — gap is proof-of-profit and hazard fidelity, not dead mechanics.
