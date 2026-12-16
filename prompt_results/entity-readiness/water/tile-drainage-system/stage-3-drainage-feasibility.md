# Stage 3 — Drainage feasibility and soil-water gates (tile drainage)

Verdict: **Fully functional** [source-verified].

- `tileDrainageForSoilWater` applies the coefficient; `effectiveDrainageCoefficientMmPerDay` derates ×0.15 on blowout and ×0.25 on blocked outlet (plus condition, outlet control and asset service); `tileReopensField` requires soil temperature ≥ 2 °C.
- Trace: `tile-drainage.ts:185-230`.
