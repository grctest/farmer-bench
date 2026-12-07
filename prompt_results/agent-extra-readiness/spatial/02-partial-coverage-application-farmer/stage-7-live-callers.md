# Stage 7: Live callers

Trace live callers of the four deposit helpers.

Verdict: **Functional (three of four); one helper dead.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | All exported. |
| Reachable | 3 of 4 | See table. |
| Executed | 3 of 4 | From the scheduler zone commit. |
| Effective | Yes for the three | Real `zoneSoils` mutations. |
| Observable/recoverable | Partial | Zone detail. |
| Settled/durable | Yes | `zoneSoils`. |
| Repeatable/economical | Yes | Deterministic. |

## Live caller table

| Helper | Caller chain | Live? |
| --- | --- | --- |
| `applyFertilizerToZones` | `crop-zone-commit.ts:699` ← `applyZoneDECommit` ← `scheduler/index.ts:1084,2467` | Yes |
| `applyManureToZones` | `crop-zone-commit.ts:123,625` | Yes |
| `applySprayToZones` | `crop-zone-commit.ts:730` | Yes |
| `bufferMaskBlocked` | none | No |
| `spreadPestZoneToZone` | `crop-zone-commit.ts:998,1007` | Yes |
| `coverageCappedRate` | internal `:544,821,1029` | Yes (indirect) |

- Source symbol: `spatial-nutrients-spray-health.ts`.
- Evidence class: source-verified via `grep` over `src/farmbench`.

The three deposit helpers are reached from tool-driven work orders, not tests only. `bufferMaskBlocked` is the one published helper with no caller.
