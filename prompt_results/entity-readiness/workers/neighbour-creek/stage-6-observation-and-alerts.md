# Stage 6 — Observation and alerts

**Verdict: Mostly functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `communityReport` band/distance/bearing/flags | `src/farmbench/engine/community.ts:382-458` | source-verified |
| `communityAlerts` enabling tool | `src/farmbench/engine/community.ts:1182-1213` | source-verified |
| `get_drift_risk` advisory observation | `src/farmbench/tools/registry/community.ts:1629-1665` | source-verified |
| NAV standing split not disclosed | `community.ts:357-368`; `scoring.ts:400-422` | source-verified |

## Complete trace

- Agent sees band, distance/bearing, `waterBody` flag and enabling tools; drift risk published as advisory.
- NAV effect of standing undisclosed (NB-03); no hard setback alert tied to the creek id (CR-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing band/distance/next tool visible — yes. Hidden NAV effect — NB-03.

## Findings raised here

- NB-03 (Low), CR-01 (Medium).
