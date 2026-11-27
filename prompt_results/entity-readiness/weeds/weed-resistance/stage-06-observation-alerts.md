# Stage 06 — Observation and alerts

**Gate bottom line:** PASS.

Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Trace

- **Exposed** — `scout_field` (`field-work.ts:356`) and `get_field_status` (`observability.ts:435`) are single registrations.
- **Reachable** — Scouting produces a noisy observation and appends a scouting record used by the spray gate (`field-work-resistance.ts:118-172`).
- **Executed** — `scout_field` computes seedbank stage, `weedLadderCostOrdering` and `scoutingVisibleResistance` (`field-work.ts:423,583-590`).
- **Effective** — Alerts carry `enablingTool` values (`scout_field`, `get_crop_guide`) and resistance blocks are machine-readable (`observability.ts:389-415`).
- **Observable** — Hidden soil moisture is never revealed; `sensorIrrigationAdvice` noise applies only to irrigation advice.
- **Settled** — Scouting itself charges no weed-tool cost (`field-work.ts:589-590`).
- **Repeatable** — No dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Scouting discloses ladder and thresholds | `field-work.ts:583-590` | source-verified | PASS |
| Alerts carry enabling tools | `observability.ts:389-415` | source-verified | PASS |

## Findings raised in this stage

- **WFD-03 (Low)** — `projectWeedSeedbank` now has a live read caller but still never reaches settlement See [findings-and-fixes.md](findings-and-fixes.md).
- **WFD-05 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
