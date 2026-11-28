# Stage 02 — Inspection and condition decay

Verify the seeded inspection draw, failure stamps, Night condition loss and passed-inspection stamps. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed** (no dispatcher probe authorized).

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Inspection formula | infrastructure-assets.ts:410-461 `inspectInfrastructureAsset`: `min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)` | source-verified | exact formula |
| Seeded stream | `uniform(seed,'machinery',...,`infrastructure:<id>`)` | source-verified | deterministic |
| Failed draw | sets `failed`/`failedYearIndex`/`failedDay`, not the condition penalty | source-verified | as specified |
| Night loss | infrastructure-assets.ts:1425 `conditionPct: Math.max(0, conditionPct - 15)` | source-verified | at Night |
| Passed stamp | `lastInspectedDay`/`lastInspectedYearIndex` updated | source-verified | year-boundary safe |

## End-to-end trace

- **Exposed**: `inspect_infrastructure_asset` in tools/registry/infrastructure.ts
- **Reachable**: requires a registered asset id; no caller-supplied risk
- **Executed**: handler calls engine inspector; draw from persisted state + seed
- **Effective**: failure flag or inspection stamp persisted; condition loss applied only at Night
- **Observable**: status rows and failure notices disclose state
- **Settled / durable**: failure feeds NAV once via scoring.ts:557
- **Repeatable**: one inspection per year via `lastInspectedYearIndex` guard

## Verdict

Fully functional. Finding: none.
