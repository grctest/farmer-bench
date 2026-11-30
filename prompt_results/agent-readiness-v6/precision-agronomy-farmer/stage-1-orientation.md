# Stage 1 — Orientation (precision agronomy)

**Verdict:** Exposed and reachable. Field/zone truth, climate and information freshness are observable; the value-of-information tool is explicitly descriptive, so the agent cannot see a priced decision seam (F08-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Field/zone/climate reads | `get_field_status`, `get_zone_detail`, `get_climate` in `src/farmbench/tools/registry/observability.ts` / `field-work.ts#fieldWorkToolEntries` | source-verified | pass |
| Advice freshness | `src/farmbench/engine/info-network.ts#adviceObservation` | source-verified | pass |
| Information portfolio | `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries:68-80` | source-verified | advisory-only (F08-02) |
| Observation projection | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | pass |
| No trial alert/VOI pricing | no trial source in `observe-alerts.ts`; no noise multiplier in `scoring.ts` | source-verified | F08-02, F08-03 |

## Complete trace

- **Exposed:** one registry entry per read; provider-visible; no shadow duplicate found.
- **Reachable:** reads are phase-open, no enabling capital; active-domain gating only.
- **Executed:** `invokeTool` routes to read handlers; no state mutation.
- **Effective:** returns persisted field/zone/information truth, not caller labels; `adviceObservation` derives from installed info products.
- **Observable/recoverable:** `get_observation` surfaces freshness and sensor coverage; trial confidence is returned as `confidence:'none'` with null estimate (F08-01/F08-03).
- **Settled/durable:** read-only; no ledger/NAV mutation.
- **Repeatable/economical:** idempotent reads on any tick.
- **Finding links:** F08-02, F08-03.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Historical stage analysis above is retained; no runtime probe was run.
