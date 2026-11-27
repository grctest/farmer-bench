# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year make the regime baseline consequential, or is it a cosmetic label?

## Source-verified consequentiality

The regime is **not cosmetic** on the live path:

- `applyClimateRegime` changes temperature, precipitation, et0, solar and wind for every day of the active regime (`src/farmbench/engine/weather.ts:1104-1185`).
- Those values drive soil water, crop GDD/yield (`agronomy.ts:880-890`), forage and livestock thermal bands (`livestock-husbandry.ts:186-249`), and work-window trafficability indirectly through soil.
- `lat.md/environmental-systems#Environmental readiness integration` asserts regime-aware weather settles in a 365-day run.

## Evidence limitation

- The persona's published counterfactual is `cropLens('multi-year-climate-regime-farmer', 'growing crops yield', 170, 60, ['stable-regime','adverse-regime'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:792-795`).
- `cropLens` produces a declarative opening-state yield patch (`lifecycle-drivers-environmental.ts:441-455`); `environmentalLensCounterfactual` computes NAV of the two patched states (`:120-136`). It does **not** run two seeded seasons under different regimes.
- Root `README.md` states the shipped driver is unprofitable on seeds 1–3 and that the benchmark is partial. No fixed-seed multi-year regime playthrough with a profit comparison is committed here.

## Runtime status

**Runtime-probed: none.** `bun` is unavailable, so no seed-1 / multi-year run, no `get_climate` dispatch and no lens execution was performed. Statements are source-verified only.

**Verdict:** mechanically consequential; end-to-end profit evidence for regime planning is **unproven**.
