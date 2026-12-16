# Stage 9 — Drainage interaction (irrigation window)

Verdict: **Fully functional** [source-verified].

- Drainage math and outlet control share the irrigated water state, so over-irrigation and blocked drainage compound.
- Trace: `tile-drainage.ts`, `water-operations.ts#setDrainageOutlet`.
