# Stage 11 — Failure modes and recovery (robotic milker, rerun3)

Verified current: scale-not-met, cap-exceeded, insufficient cash, duplicate, advisory/unbound rule, no power, worn condition and failed Night execution all produce specific non-destructive rejections with an actionable path; no failed automation mints milk, inventory or cash. Verdict: mostly functional (RM-03 log flag).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Purchase failures | `buyAutomationAsset` codes | source-verified | pass |
| Duplicate failure | `ALREADY_INSTALLED` | source-verified | pass |
| Advisory/unbound | `no_execution_seam`, `no_enabled_rule` | source-verified | pass |
| No power / worn | `power_unavailable`, `assetForRule` condition filter | source-verified | pass |
| No dairy herd no-op | `autoMilking` returns empty notes | source-verified | pass; RM-03 |

## Full trace

- **Tool/action:** failing buy/service/set/Night paths.
- **Handler:** all gates before posting; notices name enabling tools.
- **Recovery:** add dairy herd, service, refuel, bind rule; no destructive side effects.

## Findings / now-fixed

- RM-03 carried here: a no-dairy-herd night can be logged `applied:true` despite no stamp.
- Now-fixed: no failed automation mints milk or cash at source.
