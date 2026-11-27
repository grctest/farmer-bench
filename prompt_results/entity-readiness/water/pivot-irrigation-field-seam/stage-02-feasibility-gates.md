# Stage 02 — Feasibility gates

**Gate bottom line:** PASS.

Read the whole loop as: the machine, the right and the field are three independent state authorities that must agree at both booking and settlement.

## Trace

- **Exposed** — `irrigate_field` (`field-work.ts:204`) and `schedule_irrigation` share `assertIrrigationOrderGates`.
- **Reachable** — Catalog parcel features and state-derived drought severity are passed at order time (`field-work-irrigation-gates.ts:67-81`).
- **Executed** — `checkIrrigationFeasibility` evaluates burst first with an `afternoon` clock (`water-rights.ts:373-388`) and returns all seven codes before accounting.
- **Effective** — Failed well/pump assets yield `IRRIGATION_ASSET_FAILED` with `repair_infrastructure_asset` (`field-work-irrigation-gates.ts:46-65`).
- **Observable** — Each rejection carries exact data and an enabling tool where applicable.
- **Settled** — Rejections leave water, soil, ledger and work orders untouched.
- **Repeatable** — Guard paths can be retried after the enabling tool is used.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Burst gate uses state clock, not caller | `water-rights.ts:373-388,795-809` | source-verified | PASS |
| Soil/right gates precede writes | `water-rights.ts:404-489` | source-verified | PASS |
| Asset failure is a typed rejection | `field-work-irrigation-gates.ts:46-65` | source-verified | PASS |

## Findings raised in this stage

- **SF-02 (Medium)** — Setback distances that would gate the seam have no producer See [findings-and-fixes.md](findings-and-fixes.md).
- **SF-04 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
