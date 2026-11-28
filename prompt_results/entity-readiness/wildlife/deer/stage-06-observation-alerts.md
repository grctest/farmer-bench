# Stage 6: Observation and alerts

## Auditor stance

Seed `farmbench-audit-049-deer`, ruleset `standard`, planted host field, 365-day horizon. **Stage verdict: Functional.** Evidence: source-verified. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Noisy sightings | `wildlifeObservation` (`wildlife.ts:227-259`) | source-verified | ±0.25 noise × clamped multiplier, values clamped 0-1, 2 dp; all-zero truth stays zero |
| Bounded records | `recordWildlifeObservation` (`wildlife.ts:668-707`), cap 12 (`:135`), max age 30 (`:141`) | source-verified | age-filtered before append; id `WS-<year>-<day>-<n>` |
| Freshness/status | `freshWildlifeObservation` (`:465-480`), `observedWildlifePressureStatus` (`:505-533`) | source-verified | null pressure + age when stale, never stale values shown as current |
| Alerts | `wildlifeAlerts` (`wildlife.ts:710-758`) | source-verified | species, pressure %, severity, enabling tool (`scout_wildlife` or `install_wildlife_control`), optional `crop_damage` complaint |
| Status tool | `get_wildlife_status` (`tools/registry/wildlife.ts:140-200`) | source-verified | observed pressure, age, staleness, last values, control efficacy/threshold/net benefit |
| Catalogue in observation | `observe.ts:561,1913` via `WILDLIFE_CONTROLS` | source-verified | costs/targets/efficacy disclosed to agents |

## Complete trace

| Gate | Evidence |
|---|---|
| Exposed | `scout_wildlife` and `get_wildlife_status` registered once, provider-visible (`tools/registry/wildlife.ts:25-100,140-200`); aliases declared at `input-schema-fallbacks.ts:95-96`. |
| Reachable | Scout requires cash (`scoutingCostCents`, `tools/registry/wildlife.ts:47-57`); status is read-only and callable in all phases. |
| Executed | Scout draws noisy values from hidden truth and appends a record via `recordWildlifeObservation`; `postLedgerEntry` charges the fee. |
| Effective | Status/alerts are derived from persisted records, not caller labels; high observation raises a `crop_damage` complaint path (`wildlife.ts:536-549,746-755`). |
| Observable/recoverable | Stale observation reports `pressure: null`, `observationAgeDays`, `stale: true`; alert names the next enabling tool; cap rejection is `RECORD_CAP_EXCEEDED`. |
| Settled/durable | Records persist on `field.wildlife.observations`; age filters use year/day clock (`wildlife.ts:473-475`). No runtime tick probe. |
| Repeatable/economical | Deterministic noise by seed/field/day; repeat scouting is bounded by the 12-record cap. |

## Stage-specific trace

For `deer`, a scout on a planted host field at day 210 publishes a noisy 2-dp pressure in `0..1`; the hidden `uniform` draw is never returned. An alert fires at `pressure ≥ 0.3` with severity high at `≥ 0.55` (`wildlife.ts:731-743`), naming `deer` as the top entry and the next enabling tool. A `crop_damage` complaint requires pressure `≥ 0.55` and a finite `field.acres` (`:544-548`). An all-zero scout still creates the latent damage seam (WLD-deer-08, Low).

## Stage findings and fixes

WLD-deer-06 (Low, cap wording), WLD-deer-08 (Low, all-zero seam). See `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a fresh high-pressure deer observation produces a specific alert with `install_wildlife_control` and, at ≥0.55, `file_complaint`.
- Negative: a 31-day-old observation reports `stale: true` with null pressure and no alert; a 13th scout returns `RECORD_CAP_EXCEEDED`.
- Probe status: **not run**.
