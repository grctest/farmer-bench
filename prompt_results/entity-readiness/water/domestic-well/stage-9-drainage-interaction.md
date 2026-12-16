# Stage 9 — Drainage interaction (domestic well)

Verdict: **Fully functional** [source-verified].

- `tileDrainageForSoilWater`, `drainedWaterloggingFactor` (WFPS 0.55–0.8), `drainageTrafficabilityGain` (cap 0.25), `effectiveDrainageCoefficientMmPerDay` (blowout ×0.15, blocked outlet ×0.25) and `setDrainageOutlet` act on the same field water state that irrigation fills, so over-irrigation and blocked drainage compound.
- Trace: `tile-drainage.ts`, `water-operations.ts#setDrainageOutlet`.
