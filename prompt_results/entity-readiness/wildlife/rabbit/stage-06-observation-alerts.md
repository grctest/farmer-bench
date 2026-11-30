# Stage 6 — Observation and alerts (rabbit)

Scope: verify noisy scouting, bounded records, freshness and alerts disclose species, pressure, threshold, controls and next enabling tool without leaking hidden truth. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Noisy sightings | `wildlifeObservation` (`wildlife.ts:227-259`) | source-verified | ±0.25 noise × clamped 0.5–2 multiplier, 0–1 clamp, 2 dp |
| Bounded records | `recordWildlifeObservation` (`:701-746`), 12 (`:135`) / 30 d (`:141`) | source-verified | age-filtered before append; `WS-*` ids |
| Freshness | `freshWildlifeObservation` (`:489-505`), `observedWildlifePressureStatus` (`:530-558`) | source-verified | null pressure + age when stale |
| Alerts | `wildlifeAlerts` (`:748-797`) | source-verified | species, pressure %, severity, `enablingTool`, optional complaint |
| Status tool | `tools/registry/wildlife.ts:148-236` | source-verified | pressure/age/staleness/controls/thresholds/totals |
| All-zero guard | `wildlife.ts:725-730` | source-verified | no seam on all-zero scout (WLD-rabbit-08 resolved) |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `scout_wildlife` (91.1), `get_wildlife_status` (91.3, read-only) |
| Registration / availability | `tools/registry/wildlife.ts:24-101,148-236`; scout needs cash (`:48-57`) |
| Handler | scout `:35-98`; status `:158-234` |
| Engine mutation | scout appends bounded observation and posts fee |
| Scheduler/Night caller | none |
| Persisted state / invariants | `field.wildlife.observations`, clock-keyed age filter, 12-record cap |
| Observation / alert | alerts fire at ≥0.3 (high ≥0.55), name next tool; complaint requires ≥0.55 (`:769-794`) |
| Ledger/NAV settlement | scouting fee `crop_protection` debit / `cash` credit (`tools/registry/wildlife.ts:74-86`) |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific trace

A rabbit scout on a planted host field at day 60 publishes a noisy 2-dp pressure; hidden draw is never returned. Alerts name `install_wildlife_control` when no control exists or `scout_wildlife` when one does (`:775-777`). An all-zero observation on an unseamed field now leaves state untouched (`:725-730`), closing the prior seam-side-effect finding. Caps remain module constants (WLD-rabbit-06, Low).

## Findings

WLD-rabbit-06 (Low). Resolved: WLD-rabbit-08. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: fresh high rabbit observation → alert naming `install_wildlife_control`, and `file_complaint` at ≥0.55.
- Negative: 31-day-old observation → `stale: true`, null pressure, no alert; 13th scout → `RECORD_CAP_EXCEEDED`.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. Open finding(s) carried here: `WLD-rabbit-06`. No runtime provider or full suite was run.
