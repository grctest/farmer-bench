# Stage 2 — Loss authority

## Scope

`evaluateDisasterAid` requires a qualifying event and farm acreage from state, not a
self-attested loss.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `claim_disaster_aid` / `file_disaster_aid_documents` | `tools/registry/disaster-aid.ts` (88); `tools/registry/logistics.ts` (2304) | source-verified |
| Handler | filing read from state (`aidFilingFor`); caller `lossDay`/`reportedDay` are hints and echoed | `tools/registry/disaster-aid.ts` (123, 141–146, 150–156) | source-verified |
| Event authority | event must be in `FORAGE_DISASTER_EVENTS` and cover the loss day tick window | `engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` (13–20); `#eventCoversLossDay` (167–192); `#disasterEventActiveOnDay` (194–201) | source-verified |
| Filing authority | `aidFilings` keyed by `eventId` + `yearIndex`; `filedDay` defaults to clock day | `engine/disaster-aid.ts#aidFilingFor` (104–113); `#recordAidFiling` (116–143) | source-verified |
| Decision | `evaluateDisasterAid` rejects `UNLINKED_EVENT`, `LATE_NOTICE`, `MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `INVALID_LOSS`, `INVALID_ACRES`, `NO_FILING` | `engine/disaster-aid.ts#evaluateDisasterAid` (404–572) | source-verified |
| Caller-loss check | `filing.lossDay !== input.lossDay` or `input.acres !== filing.acres` → `INVALID_LOSS` | `engine/disaster-aid.ts` (479–491) | source-verified |
| Acre ceiling | `farmAcreageForAid` sums `field.acres` **and** `field.pastureAcres` | `engine/disaster-aid.ts#farmAcreageForAid` (158–166) | source-verified |
| Prerequisites | published acreage report in current year + `cropPolicyActiveFor` | `tools/registry/disaster-aid.ts#disasterProgramPrerequisites` (46–74) | source-verified |
| Observation | `disasterAidStatus` publishes filed `lossDay`, `acres`, `recoveryCapCents` | `engine/disaster-aid.ts#disasterAidStatus` (297–364) | source-verified |
| Night caller | none for eligibility (claim path only); recovery ceiling also read by `disasterRecoveryRoomCents` | `engine/finance/insurance-night.ts` (140–177) | source-verified |
| Ledger effect | none in evaluate; claim handler posts receivable/gov_payments | `tools/registry/disaster-aid.ts` (260–276) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| Qualifying event required | **Pass** — `disasterEventActiveOnDay` intersects catalog id and event start/expiry tick window | source-verified |
| Self-attested loss rejected | **Pass** — claim uses persisted filing `lossDay`/`filedDay`; `reportedDay` is forced to clock day | source-verified |
| Acreage from state | **Partial** — claim forces `input.acres === filing.acres`, but the filing acreage is caller-declared up to a whole-farm ceiling | source-verified |
| Farm acreage ceiling is accurate | **Fail (source arithmetic)** — `farmAcreageForAid` double-counts `pastureAcres`, which is bounded to be a subset of `field.acres` (`engine/forage.ts#setPastureAcres` 172–185) | source-verified |
| Prerequisites are state-derived | **Pass** — current-year acreage report + active crop policy | source-verified |
| Caller can claim without an event | **Pass (blocked)** — `UNLINKED_EVENT` | source-verified |

## Outcome

**Pass, with FD-03 open (Medium).** Event linkage and persisted loss/filing days are
genuinely state-bound. The state acreage authority is weakened: the per-event acreage
ceiling is a caller declaration limited only by `farmAcreageForAid`, which itself
overstates the farm by summing `pastureAcres` on top of `field.acres`.


## Post-remediation status

FD-03 is implemented and verified (aidAcreageCeilingFor + fieldId ceiling); see findings-and-fixes.md implementation status.
