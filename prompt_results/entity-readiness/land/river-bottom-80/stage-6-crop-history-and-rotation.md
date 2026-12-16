# Stage 6 — Crop history and rotation (`river_bottom_80`)

Verdict: **Fully functional** [source-verified].

- `withFieldHistory` keeps four seasons and dedupes by crop year; `rotationAcceptance` returns a 0.7-floored penalty (0.12·gap + 0.04/yr consecutive, capped 0.15); `rotationDiversityIndex` is 0..1 or `undefined` when empty; `plantingRotationQuality` feeds planting.
- Zone series merge into field history (latest year wins); zone-history lag is the Medium L-04 caveat.
- Trace: `src/farmbench/engine/field-history.ts`.
