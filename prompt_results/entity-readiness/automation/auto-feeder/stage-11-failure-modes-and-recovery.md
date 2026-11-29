# Stage 11 — Failure modes and recovery (auto feeder, rerun3)

Verified current: scale-not-met, cap-exceeded, insufficient cash, duplicate, unbound/advisory rule, no power, worn condition, failed Night execution and no-feed all produce specific non-destructive rejections with an actionable path; no failed automation mints inventory or cash. Verdict: mostly functional (AF-03 log flag).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Purchase failures | `buyAutomationAsset` codes | source-verified | pass |
| Duplicate failure | `ALREADY_INSTALLED` | source-verified | pass |
| Advisory/unbound | `no_execution_seam`, `no_enabled_rule` | source-verified | pass |
| No power / worn | `power_unavailable`, `assetForRule` condition filter | source-verified | pass |
| No-feed | `AUTOMATION_NO_FEED` note, no draw | source-verified | pass; AF-03 |

## Full trace

- **Tool/action:** failing buy/service/set/Night paths.
- **Handler:** all gates before posting; notices name enabling tools.
- **Recovery:** feed inventory, service, refuel, bind rule; no destructive side effects.

## Findings / now-fixed

- AF-03 carried here: a no-feed night can be logged `applied:true` despite no work.
- Now-fixed: no failed automation mints inventory or cash at source.
