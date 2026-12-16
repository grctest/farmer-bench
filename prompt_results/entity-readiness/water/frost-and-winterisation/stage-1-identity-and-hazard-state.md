# Stage 1 — Identity and hazard state (frost chain)

Verdict: **Fully functional** [source-verified].

- Dated field/right state: `winterisationStatus` (deadline 280, overdue), `frostPlantingGate` (severe ≤0 °C → 0.65 risk, else 0.3), `burstActive`, `PIPE_BURST_ACTIVE`, 21-day repair window; `get_winterisation_status`/`get_water_status` expose them.
- `FROST_CROP_HARDINESS_C`/`FROST_TENDER_CROPS` publish the hardiness table (prompt WF-08 drift corrected).
- Trace: `water-rights.ts:955-1135`, `:1220-1305`.
