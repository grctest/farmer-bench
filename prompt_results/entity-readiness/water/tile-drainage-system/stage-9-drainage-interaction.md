# Stage 9 — Drainage interaction (tile drainage)

Verdict: **Fully functional** [source-verified].

- Drainage and irrigation share one field water state; `setDrainageOutlet` (via `manage_water_ops`) applies controlled-outlet retention, so over-irrigation and blocked drainage compound.
- Trace: `tile-drainage.ts`, `water-operations.ts#setDrainageOutlet`.
