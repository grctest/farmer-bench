# Stage 01 — Machine authority

**Gate bottom line:** PASS

machine, right and field are three independent state authorities that must agree at booking and settlement.

## Trace

- **Exposed** — `manage_water_ops action=pivot` (`tools/registry/water-operations.ts:127-141`) and `inspect_pivot` (`field-work.ts:272`) are single registrations.
- **Reachable** — `servicePivot` requires an existing field, cash ≥6,000¢ and uniformity <100 (`water-operations.ts:504-515`).
- **Executed** — Service raises `pivotUniformityPct` by `PIVOT_SERVICE_GAIN = 8` and posts one ledger entry (`:516-537`).
- **Effective** — `pivotUniformityFactor` returns 1 at ≥85% else `max(0.5,0.55+pct/200)` (`water-rights.ts:601-619`) and multiplies settled water (`water-rights.ts:1179-1214`).
- **Observable** — `manage_water_ops action=status` lists pivot uniformity; `walkPivotInspection` publishes the missed-share notice.
- **Settled** — Service cost posts to `repairs`/`cash` once; uniformity persists on the field.
- **Repeatable** — A second service at 100% returns `ALREADY_CONTAINED`; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Service gain and cost | `water-operations.ts#servicePivot:504-538` | source-verified | PASS |
| Uniformity gate at settlement | `water-rights.ts:601-619,1179-1214` | source-verified | PASS |
| Status exposes uniformity | `tools/registry/water-operations.ts:225-230` | source-verified | PASS |

## Findings raised in this stage

- None. Cross-cutting verdict-level limitation is recorded in [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
