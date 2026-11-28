# Stage 03 — Feasibility gates

**Gate bottom line:** PASS with one inert sub-gate

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `irrigate_field` and `schedule_irrigation` share `assertIrrigationOrderGates` (`tools/registry/field-work-irrigation-gates.ts`); result codes are registered in `tools/tool-codes.ts`.
- **Reachable** — The order-time gate resolves parcel features from state and passes state-derived `droughtSeverityForState`.
- **Executed** — `checkIrrigationFeasibility` (`water-rights.ts#checkIrrigationFeasibility`) returns exactly `NO_WATER_RIGHT`, `SOIL_SATURATED`, `BELOW_WILTING_POINT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, plus `PIPE_BURST_ACTIVE` (`PIPE_BURST_IRRIGATION_CODE`, `:779`), each with typed `data`.
- **Effective** — Soil and right checks precede entitlement accounting; capacity subtracts `pumpedTodayLitres`; failed assets gate with `IRRIGATION_ASSET_FAILED` + `repair_infrastructure_asset`.
- **Observable** — Rejections carry field/permit ids, remaining mm/capacity and reason; the burst rejection names `repair_burst_pipe` (`water-rights.ts:795-809`).
- **Settled** — Every rejection branch returns without mutating water, soil, ledger or work-order status.
- **Repeatable** — Guard paths fail closed and can be retried after the enabling tool is used. The setback sub-gate cannot breach because the three distances have no producer — WF-02.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Seven named codes are specific and non-destructive | `water-rights.ts#checkIrrigationFeasibility:399-471,779` | source-verified | PASS |
| Drought is applied at order time too | `field-work-irrigation-gates.ts#assertIrrigationOrderGates` | source-verified | PASS (previously fixed) |
| Burst rejection enables repair_burst_pipe | `water-rights.ts#pipeBurstIrrigationGate:795-809` | source-verified | PASS |
| Setback distance inputs have no producer | `field-state.ts:189-191 vs scenario/facade/catalog` | source-verified | FAIL — WF-02 |

## Findings raised in this stage

- **WF-01 (High)** — discounted full-field entitlement. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-02 (Medium)** — setback gate has no distance producer. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
