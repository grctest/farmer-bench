# Stage 5 — Interaction with the enterprise

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Soil → yield | `soil.ts#applyNutrients / #applyLime + yield.ts` | source-verified |

## Complete trace

- **Exposed:** n/a
- **Reachable:** correct crop/window
- **Executed:** nutrient/pH pools updated
- **Effective:** yield/quality reads persisted soil
- **Observable:** scouting/soil status
- **Settled:** no separate posting
- **Repeatable:** state persists

## Fix / next step

No fix required.
