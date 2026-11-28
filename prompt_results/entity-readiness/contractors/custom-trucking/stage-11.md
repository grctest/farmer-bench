# Stage 11: Observation and the next enabling tool

This document audits the **observation and the next enabling tool** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Observation | `buildObservation` contractor slice `engine/observe-views.ts:3180-3408` (bookings + 8-week quotes for spraying/harvest/till/drill); typed at `engine/observe.ts:2078-2146`; alerts `engine/observe-alerts.ts:1612-1697` cover till/bale/plant only | source-verified |
| Seed defect | Booking `remainingCapacityPct` uses hardcoded `'farmbench'` (OBSSEED) | source-verified |
| Alerts | No service-specific alert for this service; `observe-alerts.ts:1612-1697` covers till/bale/plant only, but the compact booking slice partially compensates | source-verified |

## Gate assessment

Gate failure(s): TR-OBSSEED, TR-Q9 — see findings-and-fixes.md.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Observation | `buildObservation` | source-verified |
| Seed defect | `remainingCapacityPct` | source-verified |
| Alerts | `observe-alerts.ts:1612-1697` | source-verified |

## Findings raised by this stage

TR-OBSSEED, TR-Q9
