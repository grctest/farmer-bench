# Stage 6 — Observation and alerts

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `communityReport` band/distance/bearing/kind | `src/farmbench/engine/community.ts:382-458` | source-verified |
| `communityAlerts` enabling tool | `src/farmbench/engine/community.ts:1182-1213` | source-verified |
| `get_drift_risk` advisory | `src/farmbench/tools/registry/community.ts:1629-1665` | source-verified |
| NAV standing split not disclosed | `community.ts:357-368`; `scoring.ts:400-422` | source-verified |

## Complete trace

- Agent sees band, 2.5 km south placement, `kind: town` and enabling tools.
- NAV effect of standing undisclosed (NB-03); no town-id setback alert (TO-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing band/distance/next tool visible — yes. Hidden NAV effect — NB-03.

## Findings raised here

- NB-03 (Low), TO-01 (Medium).
