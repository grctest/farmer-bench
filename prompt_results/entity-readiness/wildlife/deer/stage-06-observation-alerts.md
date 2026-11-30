# Stage 6 — Observation and alerts

**Verdict: fully functional** (source-verified). `wildlifeObservation:227-259` publishes noisy per-species values (clamped 0..1, all-zero stays zero); `recordWildlifeObservation:701-730` keeps ≤12 records aged ≤30 days and skips seam creation on all-zero scouts; `wildlifeAlerts:749` is published at `observe-views.ts:2662`; `get_wildlife_status` discloses pressure, threshold and candidate-control recommendations with acres-scaled totals. Gates all PASS. **Evidence class:** `source-verified`.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
