# Stage 04 — Source selection under drought

**Gate bottom line:** PASS with an observation gap.

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — No separate tool: selection is an engine/catalog helper surfaced through `get_water_status` (`tools/registry/water.ts:135-163`).
- **Reachable** — `get_water_status` derives `requiredMl` and `requiredDailyLpm` from crop-stage-weighted deficit, or falls back to the 25 ML planning allowance (`water.ts:115-134`).
- **Executed** — `selectWaterSource` filters `annual_limit_ml >= requiredMl`, availability >0 and optional `requiredDailyLpm`, then sorts by `waterSourceCostCents`, reliability desc, id (`catalog/water.ts:118-152`).
- **Effective** — Well cut `1 − 0.25·severity`, reclaimed `1 − 0.1·severity`, surface cutoff `0.35 + (1−reliability)·0.5` (river = 0.475) are deterministic (`catalog/water.ts:63-79`); `droughtSeverityForState` is now graded via `eventSeverityMagnitude` (`water-rights.ts:294-303`).
- **Observable** — `get_water_status` publishes severity, availability factor, reliable and deliverable flow, cost per ML and recommended flag per source (`water.ts:144-163`).
- **Settled** — Selection affects advice only; settlement recomputes capacity from the persisted right and current severity (`water-rights.ts:1122-1134`).
- **Repeatable** — Deterministic for a fixed seed and event band; a null recommendation is not explained — WF-04.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Filter and sort order match the prompt | `catalog/water.ts#selectWaterSource:136-151` | source-verified | PASS |
| Surface cutoff is 0.475 for reliability 75% | `catalog/water.ts:76-78; water.json:23` | source-verified | PASS |
| Drought severity is now graded, not binary | `water-rights.ts#droughtSeverityForState:294-303` | source-verified | PASS (prior Medium fixed) |
| Drought cut visible in get_water_status | `tools/registry/water.ts:151-161` | source-verified | PASS (prior Medium fixed) |
| Null recommendation carries no reason | `tools/registry/water.ts:176 vs catalog/water.ts:136` | source-verified | FAIL — WF-04 |

## Findings raised in this stage

- **WF-04 (Medium)** — A drought with no deliverable catalog source yields a null recommendation with no reason See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
