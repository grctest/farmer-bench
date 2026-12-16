# Stage 5 - Reachability

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `get_competitors` in `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | source-verified | pass |
| Reachable | Tool is provider-visible; calls `shareArenaCapacity`, `clearSharedMarket` and `relativeNavRanking` | source-verified | pass |
| Executed | Read-only handler returns published rows | source-verified | pass |
| Effective | Relative-NAV context published without mixing into the official board | source-verified | pass |
| Observable | Enabling tool hints on capacity rows | source-verified | partial |
| Settled | Cannot refuse a full queue because it is read-only | source-verified | Low caveat (NH-05) |

**Verdict.** Partial: NH-04 (named advance helper is a validity wrapper) and NH-05 (read-only tool cannot refuse a full queue) remain Low naming/scope caveats.
