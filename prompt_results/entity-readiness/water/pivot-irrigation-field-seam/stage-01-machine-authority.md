# Stage 01 — Machine authority

**Gate bottom line:** PASS.

Read the whole loop as: the machine, the right and the field are three independent state authorities that must agree at both booking and settlement.

## Trace

- **Exposed** — `manage_water_ops action=pivot` (`tools/registry/water-operations.ts:127-141`) and `inspect_pivot` (`tools/registry/field-work.ts:233`) are single registrations.
- **Reachable** — `servicePivot` requires an existing field, cash ≥6,000¢ and uniformity <100 (`water-operations.ts:509-515`).
- **Executed** — Service raises `pivotUniformityPct` by `PIVOT_SERVICE_GAIN = 8` and posts one ledger entry (`:516-537`).
- **Effective** — `pivotUniformityFactor` returns 1 at ≥85%, else `max(0.5,0.55+pct/200)` (`water-rights.ts:601-619`) and multiplies settled water (`water-rights.ts:1179-1214`).
- **Observable** — `manage_water_ops action=status` lists pivots with uniformity (`water-operations.ts:225-230`); `PIVOT_UNIFORMITY` notice reports the missed share.
- **Settled** — Service cost posts to `repairs`/`cash` once; uniformity persists on the field.
- **Repeatable** — A second service at 100% returns `ALREADY_CONTAINED`; no dispatcher season was run.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Service gain and cost | `water-operations.ts#servicePivot:504-538` | source-verified | PASS |
| Uniformity gate at settlement | `water-rights.ts:1179-1214` | source-verified | PASS |
| Status exposes pivot uniformity | `tools/registry/water-operations.ts:225-230` | source-verified | PASS |

## Findings raised in this stage

- **SF-03 (Low)** — The read-only budget view is now live, so the prompt's "no live caller" premise is stale See [findings-and-fixes.md](findings-and-fixes.md).
- **SF-04 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
