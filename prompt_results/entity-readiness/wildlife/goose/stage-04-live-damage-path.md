# Stage 4 — Live damage path

**Verdict: fully functional** (source-verified). `wildlifeFieldFactor:465-487` returns 1 without a seam or planted stand, applies run-day-window damage reduced by active control efficacy, capped at 0.18 (not 0.4 — WLD-goose-01), and feeds `agronomy.ts#fieldPestQuality:1153`. `wildlifeObservation:227-259` adds clamped noise and keeps all-zero draws at zero, so hidden truth is never published. **Evidence class:** `source-verified`.
