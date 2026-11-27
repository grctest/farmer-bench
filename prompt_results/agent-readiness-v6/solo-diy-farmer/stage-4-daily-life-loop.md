# Stage 4 — Daily life loop (solo)

**Stage verdict:** Partially functional.

**Scope:** Owner fatigue, sustainable hours, rest days, hero-schedule/slip/injury risk, `blockedCapabilities`, owner exposure; dispatcher capability blocks and the no-hire recovery path through `rest_until_fit`, including critical-alert wake, horizon clamping and paused owner-operated orders.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor.ts#laborToolEntries` (`rest_until_fit` at 445) | source-verified | Registered. |
| Provider schema / aliases | `src/farmbench/tools/tool-codes.ts:126,129` | source-verified | `rest_until_fit` named as enabling tool. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts:1301-1315` | source-verified | `rest_until_fit` advances live state, no dry-run. |
| Handler | `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing`, `#ownerInjuryProbability`, `#isOwnerUnavailable`, `#ownerStatusPayload` | source-verified | Fatigue/injury truth. |
| Engine mutation | `src/farmbench/engine/owner-exposure.ts#appendOwnerExposure`, `#consumeOwnerExposure`, `#OWNER_CAPABILITY_TOOLS` | source-verified | Hazard attribution owned by `owner-exposure`. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Wellbeing night pass. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Injury records bounded. |
| Observation | `src/farmbench/engine/observe-views.ts` | source-verified | Owner status published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | No direct health posting. |

## Positive path

Hazardous calls attribute exposure via `appendOwnerExposure`; nightly `advanceOwnerWellbeing` applies fatigue/injury; `rest_until_fit` is the no-hire recovery tool and activation refuses an unavailable owner.

## Negative / guard path

`blockedCapabilities` is not a published tool field; the dispatcher enforces availability through `isOwnerUnavailable` at activation/resume. Queued hazardous work that never activates does not accumulate exposure in current source (`consumeOwnerExposure` is called at execution), so exposure is under-counted for deferred work.

## Findings

- SOL-02 (Medium): owner-hour/exposure accounting for direct chores — [findings-and-fixes.md](findings-and-fixes.md).
