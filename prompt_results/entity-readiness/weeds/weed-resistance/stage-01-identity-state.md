# Stage 01 — Identity and state

**Gate bottom line:** PASS.

Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Trace

- **Exposed** — `get_field_status` (`tools/registry/observability.ts:435`) publishes `weedRisk` from `weedRiskView:365-430`; `scout_field` (`field-work.ts:356`) publishes observations.
- **Reachable** — Reads are phase `*`; no hidden enabling tool is needed to see persisted seedbank/carryover/resistance.
- **Executed** — `field-state.ts:110,114` declares optional `weedSeedbank`/`herbicideCarryover`; defaults are `DEFAULT_WEED_SEEDBANK`/`DEFAULT_HERBICIDE_CARRYOVER` at `agronomy.ts:979-994`.
- **Effective** — State values are clamped 0..1 by their engine helpers (`soil.ts:1146-1150,1224`); `invariants.ts:489-490` validates both.
- **Observable** — `weedRiskView` returns seedbank, stage, carryover, resistance, projection and alerts with `advisory:true` (`observability.ts:416-429`).
- **Settled** — Readers mutate nothing; the live tick writer is `agronomy.ts:979`.
- **Repeatable** — State persists on `field`; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Bounded state and defaults | `soil.ts:1146-1150,1224; field-state.ts:110,114` | source-verified | PASS |
| State-derived readouts | `observability.ts#weedRiskView:365-430` | source-verified | PASS |
| Invariant coverage | `invariants.ts:489-490` | source-verified | PASS |

## Findings raised in this stage

- **WFD-03 (Low)** — `projectWeedSeedbank` now has a live read caller but still never reaches settlement See [findings-and-fixes.md](findings-and-fixes.md).
- **WFD-05 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
