# Stage 5: Partial coverage

Is a zone commit refused until its coverage is fully applied?

**Verdict: Functional.**

| Trace field | Evidence |
|---|---|
| Tool/schema | `applyZoneCompletion` (`zone-commit.ts:72-74`); `commitZone` (`work-orders.ts:1345-1357`) |
| Registration/availability | both throw `TypeError` for an incomplete zone |
| Handler | `isZoneComplete` reads `zoneProgress[zoneId] >= 100` (`work-orders.ts:1316-1319`) |
| Engine mutation | none before the completeness check |
| Scheduler/Night caller | only `newlyCompletedZones` are committed (`scheduler/index.ts:1059`), which by definition crossed 100% |
| Persisted state/invariants | zone progress bounded 0..100 by `assertCoverageInvariants` (`work-orders.ts:1429-1433`) |
| Observation/alert | none |
| Ledger/NAV | none |
| Source symbol | `src/farmbench/engine/scheduler/work-orders.ts#commitZone` |
| Evidence class | source-verified |

There is no agent tool that commits a zone directly, so the refusal is an engine invariant rather than an agent-facing rejection. A partially worked zone cannot be committed through the scheduler.

Caveat: `zoneWorkedFraction` (`crop-zone-commit.ts:95-102`) passes the zone's fraction into the D/E kernels, so within a completed zone the kernel can still price a partial worked fraction; that is per-zone partial application, not a partial-zone commit.
