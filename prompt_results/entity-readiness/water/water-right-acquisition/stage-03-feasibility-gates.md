# Stage 03 — Feasibility gates

**Gate bottom line:** PASS with one inert sub-gate.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `irrigate_field` and `schedule_irrigation` share `assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts:32-143`); all result codes are registered in `tools/tool-codes.ts:212-559,649`.
- **Reachable** — Order-time gate resolves catalog parcel features from state (`field-work-irrigation-gates.ts:67-81`) and passes state-derived `droughtSeverityForState` (`:79`).
- **Executed** — `checkIrrigationFeasibility` (`water-rights.ts:360-489`) returns the exact codes `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` with typed `data`.
- **Effective** — Soil and right checks precede entitlement accounting (`:404-463`); capacity subtracts `pumpedTodayLitres` (`:464-479`); failed assets gate with `IRRIGATION_ASSET_FAILED` + `repair_infrastructure_asset` (`field-work-irrigation-gates.ts:46-65`).
- **Observable** — Rejections carry field/permit ids, remaining mm/capacity and reason; burst rejection names `repair_burst_pipe` (`water-rights.ts:794-809`).
- **Settled** — All rejection branches return without mutating water, soil, ledger or work-order status.
- **Repeatable** — Guard paths fail closed and can be retried once the enabling tool is used; the setback gate cannot breach because distances are never seeded — WF-02.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Seven named codes are specific and non-destructive | `water-rights.ts#checkIrrigationFeasibility:349-479` | source-verified | PASS |
| Drought is applied at order time too | `tools/registry/field-work-irrigation-gates.ts:79` | source-verified | PASS (prior Medium fixed) |
| Burst enables repair_burst_pipe | `water-rights.ts#pipeBurstIrrigationGate:795-809` | source-verified | PASS |
| Setback data has no producer | `field-state.ts:189-191 vs all scenario/catalog files` | source-verified | FAIL — WF-02 |

## Findings raised in this stage

- **WF-02 (Medium)** — The setback gate is live at order and settlement but its three distance inputs have no producer See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-01 (High)** — A caller can understate acres and buy a full-field right at a discounted price See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
