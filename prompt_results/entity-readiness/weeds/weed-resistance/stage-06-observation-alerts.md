# Stage 06 — Observation and alerts

**Gate bottom line:** PASS

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Trace

- **Exposed** — `scout_field` and `get_field_status` publish weed state and thresholds.
- **Reachable** — Reads are available in the crop phase; no enabling tool beyond scouting for a spray.
- **Executed** — `weedRiskView` (`observability.ts:379-435`) computes stage and projection; `observe-alerts.ts:1532` publishes carryover; `observe-views.ts:1798` publishes weed stage.
- **Effective** — Alerts include `WEED_RESISTANCE_LIMIT`, `WEED_RESISTANCE_BUILDING` and `HERBICIDE_CARRYOVER_HIGH`, each with an `enablingTool` (`observability.ts:402-420`).
- **Observable** — Scouting reports the published cost ladder so the agent can act before the season is lost.
- **Settled** — Readers post no cash.
- **Repeatable** — Observation is deterministic from state; no dispatcher run was authorized.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Alerts carry decision thresholds and enabling tools | `observability.ts:402-420` | source-verified | PASS |
| Weed state reaches buildObservation | `observe-views.ts:1798; observe-alerts.ts:1532` | source-verified | PASS |

## Findings raised in this stage

- **WF-D-05 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
