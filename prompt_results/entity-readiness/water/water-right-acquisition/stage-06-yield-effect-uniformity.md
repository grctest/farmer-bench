# Stage 06 — Yield effect and uniformity

**Gate bottom line:** PASS with advisory duplicates

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `inspect_pivot` (`field-work.ts:272`) and `manage_water_ops action=pivot` (`tools/registry/water-operations.ts:127-141`); `schedule_irrigation` carries sensor advice.
- **Reachable** — `servicePivot` requires an existing field, cash ≥6,000¢ and uniformity <100 (`water-operations.ts:504-515`).
- **Executed** — Service applies `PIVOT_SERVICE_GAIN = 8` and posts one ledger entry; `pivotUniformityFactor` returns 1 at ≥85% else `max(0.5, 0.55+pct/200)` (`water-rights.ts:601-619`).
- **Effective** — Uniformity multiplies settled field water (`water-rights.ts:1179-1214`); `walkPivotInspection` publishes the missed-share notice and `variableIrrigationFactor` applies zone factors.
- **Observable** — Pivot uniformity is on `manage_water_ops action=status` and `get_field_status`.
- **Settled** — Service cost posts once; uniformity persists on field state.
- **Repeatable** — A second service at 100% returns `ALREADY_CONTAINED`. The `yield.ts#waterStressFactor` alias and `timing-curves.ts#lodgingLossFactor` remain advisory duplicates — WF-06/07.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Uniformity factor reaches settlement | `water-rights.ts:601-619,1179-1214` | source-verified | PASS |
| Service is live and priced | `water-operations.ts#servicePivot:504-538` | source-verified | PASS |
| Yield stress duplicate is advisory | `yield.ts:89,175 vs soil.ts#waterStress` | source-verified | LOW — WF-06 |
| Lodging helper advisory only | `timing-curves.ts:694; validity/metamorphic.ts:120` | source-verified | LOW — WF-07 |

## Findings raised in this stage

- **WF-06 (Low)** — yield.ts waterStressFactor is a duplicate advisory alias. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-07 (Low)** — lodgingLossFactor remains advisory only. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
