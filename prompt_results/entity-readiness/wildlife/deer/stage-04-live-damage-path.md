# Stage 4 — Live damage path

**Verdict: fully functional** (source-verified). `wildlifeFieldFactor:465-487` returns exactly 1 when the `WildlifeFieldState` seam is absent or no stand is planted; otherwise it applies run-day-window, control-reduced damage capped at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` (not 0.4 — WLD-deer-01) and feeds `agronomy.ts#fieldPestQuality:1153`. `wildlifeObservation:227-259` adds clamped noise and keeps all-zero draws at zero — hidden truth is never published. **Evidence class:** `source-verified`.
