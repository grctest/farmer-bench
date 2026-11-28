# Stage 09 — Observation and auditability of the margin

Verify observation reports per-cut revenue, cumulative costs, cull share, demand headroom and net margin. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Observation | engine/observe.ts `buildObservation` — grep for `flower|bunch|florist` yields only `floweringHotDays` weather field | source-verified | absent |
| Nearby but unrelated | `retainedMarginCents` at :2638 is futures margin, not flower margin | source-verified | not a substitute |
| Plan vs result | `get_field_budget` is a caller-authored plan, not a result | source-verified | not a substitute |

## End-to-end trace

- **Exposed**: no margin view
- **Reachable**: n/a
- **Executed**: n/a
- **Effective**: agent cannot manage the bottom line from observation
- **Observable**: **gap**
- **Settled / durable**: n/a
- **Repeatable**: n/a

## Verdict

Not functional. Finding: FBE-03 (High).
