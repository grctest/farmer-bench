# Stage 5 — Cold chain — preventive herd-health farmer

**Stage verdict: Partially functional.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Night caller | Evidence class |
|---|---|---|---|---|
| `advanceHerdWorkNight`, `vaccineEfficacy`, `get_herd_status`, power status | engine + `tools/registry/observe.ts` | `engine/herd-work.ts#herdWorkFor:86`, `#advanceHerdWorkNight:438` | `engine/labor-system.ts:700`; `engine/vaccine-efficacy.ts:7` | source-verified |

## Complete trace

Outage warming, excursion thresholds, efficacy decay and recovery after power returns are wired. The gap is PHH-8: a powered farm with no `extendedSystems.herdWork` seam returns a synthetic zero-excursion fridge and Night returns state unchanged, so a programme-only farm reports a perfect cold chain that was never recorded.

## Findings touching this stage

- **PHH-8 (Low) — synthetic zero-excursion fridge with no first-use materialization.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
