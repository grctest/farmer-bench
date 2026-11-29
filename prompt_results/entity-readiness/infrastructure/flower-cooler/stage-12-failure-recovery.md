# Stage 12 — Failure modes and recovery

**Stage verdict:** Partial
**Findings:** F-C1, F-C4
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Gate codes | `infrastructure-assets.ts#COOLING_REQUIRED_CODE / #COOLER_FULL_CODE` | source-verified |

## Complete trace

- **Exposed:** codes defined
- **Reachable:** only if cooler exists
- **Executed:** hold guards non-destructive
- **Effective:** no cash mint on rejection
- **Observable:** enabling tools disclosed
- **Settled:** n/a
- **Repeatable:** n/a

## Fix / next step

No additional fix beyond reachability and operating cost.
