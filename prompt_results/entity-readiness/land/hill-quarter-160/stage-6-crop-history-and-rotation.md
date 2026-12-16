# Stage 6 — Crop history and rotation (`hill_quarter_160`)

Verdict: **Fully functional** [source-verified].

- Four-season bounded history, one record per crop year, 0.7-floored rotation penalty, diversity index and planting quality. Repeated corn is penalised; legume/cover credits flow through the same agronomy path.
- Zone series merge into field history; L-04 lag is Medium.
- Trace: `src/farmbench/engine/field-history.ts`.
