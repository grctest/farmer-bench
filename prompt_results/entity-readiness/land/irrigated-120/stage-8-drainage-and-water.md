# Stage 8 — Drainage and water (`irrigated_120`)

Verdict: **Fully functional** [source-verified].

- Tile defaults and drainage math, blowout/repair, Night effects; irrigation uses `parcelSupportsIrrigation`, `checkIrrigationFeasibility`, stage weights, pivot uniformity, frost guard, winterisation deadline day 280 and burst-pipe repair (65,000¢, 21-day irrigation lock).
- Trace: `tile-drainage.ts`, `water-rights.ts`, `water-operations.ts`.
