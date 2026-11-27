# Stage 7 — Profit (hive-siting hazards)

**Intent.** A fixed-seed year should reward careful, hazard-aware siting and punish lethal sites.

**Source-verified.** `docs/reference/scripted-year-baseline.json:16-20` seeds 1–3 `profitable:false`; `mechanicScenarios:47+` have no siting/apiary hazard scenario; `runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no siting lens. No paired hazard-aware vs careless season with NAV/profit deltas is published.

**Runtime probe.** Pure functions: siting hazard factors, drift deposition; no full season (Bun unavailable, no provider).

**Finding (High).** No fixed-seed proof that hazard-aware siting pays. **Fix:** add a `hive_siting` careful/control driver (score and relocate vs leave on stock/water/sprayer site) publishing colony losses, honey output, standing and profit deltas; fix F41-02 first so the careful arm can actually escape the hazard.

**Verdict:** per-tick economics are live; season-level payoff unproven.
