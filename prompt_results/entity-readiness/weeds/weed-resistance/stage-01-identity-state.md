# Stage 01 — Identity and state

**Gate bottom line:** PASS

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Trace

- **Exposed** — `scout_field` (`tools/registry/field-work.ts:395`) and `get_field_status` (`tools/registry/observability.ts:438`) are single registrations publishing weed state.
- **Reachable** — State is field-derived; `weedRiskView` reads `field.weedSeedbank`, `field.herbicideCarryover` and the work-order-derived resistance factor (`observability.ts:379-435`).
- **Executed** — All numbers are state-derived; no caller-supplied seedbank/carryover/resistance is accepted as authoritative.
- **Effective** — Values are bounded to 0..1 by the engine helpers (`soil.ts:1146,1224`, `application-constraints.ts:1547`).
- **Observable** — `weedRiskView` publishes stage, resistance, a three-season projection and alerts with `enablingTool` (`observability.ts:402-435`).
- **Settled** — Readers post no cash; the priced control path runs through work orders.
- **Repeatable** — State persists on `FieldState` and is validated by `invariants.ts:500-502`; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| State shape is engine-derived and bounded | `field-state.ts:114; soil.ts:1146,1224; application-constraints.ts:1547` | source-verified | PASS |
| Scouting publishes state-derived numbers | `observability.ts#weedRiskView:379-435` | source-verified | PASS |

## Findings raised in this stage

- **WF-D-05 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
