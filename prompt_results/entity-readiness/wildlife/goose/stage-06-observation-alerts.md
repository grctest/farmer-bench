# Stage 6 — Observation and alerts

**Verdict: fully functional** (source-verified). `wildlifeObservation:227-259` publishes noisy per-species values with all-zero preserved; `recordWildlifeObservation:701-730` bounds records at 12/30 days and skips all-zero seams; `wildlifeAlerts:749` published at `observe-views.ts:2662`; `get_wildlife_status` discloses species, threshold and candidate-control recommendations with acres totals. Gates all PASS. **Evidence class:** `source-verified`.
