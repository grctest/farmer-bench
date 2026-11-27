# Stage 03 — Advisory separation

**Gate bottom line:** FAIL on two stale premises.

Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Trace

- **Exposed** — `get_field_status` publishes the three-season seedbank projection (`observability.ts:421-426`).
- **Reachable** — Read-only, no enabling tool.
- **Executed** — `projectWeedSeedbank` composes `advanceWeedSeedbank` per event and returns a trajectory (`soil.ts:1158-1206`).
- **Effective** — It writes no seedbank and posts nothing; `advisory:true` is explicit (`observability.ts:379,428`) — WFD-03.
- **Observable** — Projection and alerts are visible to the agent.
- **Settled** — No settlement consumes the seedbank projection.
- **Repeatable** — By contrast the resistance projection IS live at settlement — WFD-01; carryover has a yield consequence — WFD-02.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Seedbank projection is advisory with a live read caller | `soil.ts:1158-1206; observability.ts:421-428` | source-verified | PASS (premise stale — WFD-03) |
| Resistance projection is not advisory any more | `agronomy.ts:333-338,1164; field-work-resistance.ts:31` | source-verified | FAIL — WFD-01 |
| Carryover reaches yield, not a plant-back refusal | `crop-completion.ts:764; yield.ts:362` | source-verified | FAIL — WFD-02 |

## Findings raised in this stage

- **WFD-01 (Medium)** — `projectResistanceTrajectory` is no longer advisory-only: it seeds settled resistance See [findings-and-fixes.md](findings-and-fixes.md).
- **WFD-02 (Medium)** — Herbicide carryover now reaches settlement, but still has no hard plant-back refusal See [findings-and-fixes.md](findings-and-fixes.md).
- **WFD-03 (Low)** — `projectWeedSeedbank` now has a live read caller but still never reaches settlement See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
