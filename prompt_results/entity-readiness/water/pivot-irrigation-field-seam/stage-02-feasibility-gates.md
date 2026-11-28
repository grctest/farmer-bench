# Stage 02 — Feasibility gates

**Gate bottom line:** PASS

machine, right and field are three independent state authorities that must agree at booking and settlement.

## Trace

- **Exposed** — `irrigate_field` (`field-work.ts:243`) and `schedule_irrigation` share `assertIrrigationOrderGates`.
- **Reachable** — Catalog parcel features and state-derived drought severity are passed at order time.
- **Executed** — `checkIrrigationFeasibility` evaluates the burst gate first with the state clock and returns all seven named codes before accounting.
- **Effective** — Failed well/pump assets yield `IRRIGATION_ASSET_FAILED` with `repair_infrastructure_asset`.
- **Observable** — Each rejection carries exact data and an enabling tool where applicable.
- **Settled** — Rejections leave water, soil, ledger and work orders untouched.
- **Repeatable** — Guard paths can be retried after the enabling tool is used; setback distances still have no producer (SF-02).

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Burst gate uses state clock | `water-rights.ts:373-388,795-809` | source-verified | PASS |
| Soil/right gates precede writes | `water-rights.ts:399-489` | source-verified | PASS |
| Asset failure is typed | `field-work-irrigation-gates.ts:46-65` | source-verified | PASS |

## Findings raised in this stage

- **SF-02 (Medium)** — setback distances that would gate the seam have no producer. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
