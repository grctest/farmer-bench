# Stage 04 — Source selection under drought

**Gate bottom line:** PASS with an observation gap

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — `get_water_status` is the single read surface for sources and the current recommendation.
- **Reachable** — Required volume and daily litres are derived from crop water deficit and state drought severity (`water.ts:120-134`), not from caller labels.
- **Executed** — `selectWaterSource` (`catalog/water.ts:118-151`) filters `annual_limit_ml >= requiredMl`, `waterSourceDroughtAvailability > 0` and daily capacity, then sorts by `waterSourceCostCents`, reliability desc, then id.
- **Effective** — The well cut `1−0.25·severity`, reclaimed cut `1−0.1·severity` and surface cutoff `0.35+(1−reliability)×0.5` (`catalog/water.ts:63-79`) are deterministic for a seeded drought and drive the purchased capacity/tariff.
- **Observable** — Per-source availability, cost and capacity are published; when no source qualifies the readout emits a bare `null` recommendation with no reason — WF-04.
- **Settled** — The read posts no cash and mutates no state.
- **Repeatable** — Selection is deterministic; severity 1 makes the 75%-reliable river source unavailable (cutoff 0.475). No dispatcher run was authorized.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Filter and sort order | `catalog/water.ts#selectWaterSource:118-151` | source-verified | PASS |
| Drought cuts and surface cutoff | `catalog/water.ts#waterSourceDroughtAvailability:63-79` | source-verified | PASS |
| Required volume is state-derived | `water.ts:120-134` | source-verified | PASS |
| Null recommendation without reason | `water.ts:135-182` | source-verified | FAIL — WF-04 |

## Findings raised in this stage

- **WF-04 (Medium)** — no reason when no source is deliverable. See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
