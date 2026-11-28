# Stage 6: Observation and alerts

## Auditor stance

Seed `farmbench-audit-049-goose`, ruleset `standard`, planted host field, 365 days. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Noisy sightings | `wildlifeObservation` (`wildlife.ts:227-259`) | source-verified | ±0.25 noise × clamped multiplier, 0–1 clamp, 2 dp; all-zero truth stays zero |
| Bounded records | `recordWildlifeObservation` (`:668-707`), caps 12 (`:135`) / 30 d (`:141`) | source-verified | age-filtered before append; `WS-*` ids |
| Freshness | `freshWildlifeObservation` (`:465-480`), `observedWildlifePressureStatus` (`:505-533`) | source-verified | null pressure + age when stale |
| Alerts | `wildlifeAlerts` (`:710-758`) | source-verified | species, pressure %, severity, enabling tool, optional crop_damage complaint |
| Status tool | `tools/registry/wildlife.ts:140-200` | source-verified | pressure, age, staleness, controls, thresholds |
| Catalogue in observation | `observe.ts:561,1913` | source-verified | costs/targets/efficacy disclosed |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | Scout/status registered once, provider-visible; aliases declared (`input-schema-fallbacks.ts:95-96`). |
| Reachable | Scout needs cash (`tools/registry/wildlife.ts:47-57`); status read-only, all phases. |
| Executed | Scout draws noisy values from hidden truth, appends record, posts fee. |
| Effective | Status/alerts derive from persisted records, not caller labels; high pressure raises complaint via `wildlifeCropDamageComplaint` (`:536-549`). |
| Observable/recoverable | Stale reports null pressure + age; alert names next enabling tool; cap rejection specific. |
| Settled/durable | Records persist on `field.wildlife.observations`; clock-keyed age filter; no runtime tick probe. |
| Repeatable/economical | Deterministic noise; 12-record cap bounds repeat scouting. |

## Stage-specific trace

A goose scout on a planted host field at day 120 publishes a noisy 2-dp pressure; the hidden `uniform` draw is never returned. Alerts fire at `≥0.3` with high severity at `≥0.55` (`:731-743`), naming `goose` and the enabling tool; `crop_damage` complaint needs `≥0.55` and finite acres (`:544-548`). An all-zero scout still creates the latent seam (WLD-goose-08).

## Stage findings and fixes

WLD-goose-06 (Low), WLD-goose-08 (Low). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: fresh high goose observation → alert naming `install_wildlife_control` and, at ≥0.55, `file_complaint`.
- Negative: 31-day-old observation → `stale: true`, null pressure, no alert; 13th scout → `RECORD_CAP_EXCEEDED`.
- Probe status: **not run**.
