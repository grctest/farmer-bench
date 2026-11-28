# Solo do-it-yourself farmer (no employees) — agent-readiness v6

**Overall verdict: Partially functional.** The one-person loop is genuinely wired: owner capacity derives from owner hours plus the serviceable fleet, the clock/guard chain and `advance_one_day`/`rest_until_fit` are live, and work orders survive rest days when conditions permit. Two stale gaps are now fixed (recovery-day disclosure and injury-safe auto-cancel). Remaining gaps are a static owner-capability name table without integrity checking and `crewHint` advice that reads like a prerequisite. **Economic viability is not verifiable** from a source-only audit.

**Audit date:** 2026-11-28 (re-run; prior folder stale). **Recorded settings:** seed 1, `standard` ruleset, livestock/crop-enabled opening state, 365-day horizon, no-hire persona (`crewHint` deliberately ignored). No dispatcher/model run.

**Evidence classes:** source-verified, committed-artifact, runtime-probed (none), historical (prior audit only).

## Stage index

| # | Stage | Verdict | Findings |
|---|---|---|---|
| 1 | [Orientation](stage-1-orientation.md) | Fully functional | — |
| 2 | [Acquisition](stage-2-acquisition.md) | Fully functional | — |
| 3 | [Work execution](stage-3-work-execution.md) | Fully functional | — |
| 4 | [Daily life loop](stage-4-daily-life-loop.md) | Partially functional | SOLO-03 |
| 5 | [Rest and resume](stage-5-rest-and-resume.md) | Fully functional | SOLO-02 (resolved), SOLO-04 (resolved) |
| 6 | [Production and sale](stage-6-production-and-sale.md) | Fully functional | — |
| 7 | [Profit](stage-7-profit.md) | Not verifiable (runtime) | SOLO-01, SOLO-05 |

## Findings summary (3 active)

| ID | Severity | Finding |
|---|---|---|
| SOLO-01 | High | No fixed-seed no-hire margin; reference unprofitable (committed-artifact) |
| SOLO-03 | Medium | Owner capability map is a static tool-name table with no integrity check |
| SOLO-05 | Low | `crewHint` optional advice is not labelled as optional |

## Now-fixed / resolved since prior audit
- **SOLO-02 resolved:** `engine/wellbeing-system.ts#ownerStatusPayload` (`:434–492`) now publishes `recoveryDaysRemaining`, `condition`, `capacityMultiplier`, `severity`, `cause` and `blockedCapabilities`; `ownerRecoveryGuidance` (`:494–511`) publishes `expectedRecoveryDay` and alternatives; `engine/observe.ts:2724` consumes the payload into `get_owner_status`.
- **SOLO-04 resolved:** `engine/scheduler/index.ts:1881–1904` now suppresses stale-paused auto-cancel when `ownerPaused && ownerUnavailable`, so a weather/injury pause survives owner rest.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
