# Stage 5 — Recovery (restoring standing, durability, repeatability)

**Stage verdict:** **functionally present with a standing-mint exploit.** `respond_to_complaint` funds a priced mitigation, restores bounded standing, consumes the persisted complaint record/notice and publishes a `COMPLAINT_RESPONDED` notice. However, a notice-only complaint that never docked standing (an investigated security-alarm notice) is accepted and restores standing for cash — finding **NSC-11**, High. Standing and donations survive the tick and year boundary via persisted `FarmState` and snapshot invariants; a new benchmark attempt intentionally starts from a fresh opening. No runtime probe was run.

## Full trace

| Layer | Current reality | Evidence class |
|---|---|---|
| Public tool / action | `respond_to_complaint` (community, M/A/E, order 90). Description: "Consumes a complaint notice, funds a priced mitigation and restores bounded neighbour standing." `REQUIRED_TOOL_ARGS` requires a neighbour id alternative (`registry.ts:605-607`), although the handler derives it from the record/notice. | source-verified |
| Exact schema | Generated; keys `complaintId`/`complaint_id`/`noticeId` from `COMMON_TOOL_ARG_KEYS` (935-937), neighbour id from the required alternatives; `kind`/`magnitude` are not exposed (harmless here — both are persisted-derived). | source-verified |
| Registration / availability | `communityToolEntries` order 90 (`registry/community.ts:1770-1899`), no placeholder → M/A/E. | source-verified |
| Handler | `respond_to_complaint.invoke` (`registry/community.ts:1778-1897`): resolves a persisted `ComplaintRecord` **or** a notice whose code is complaint-shaped (1783-1791, using `isComplaintNoticeCode`); derives kind from record/notice (1793-1801); checks neighbour consistency (1802-1835); `magnitude = record?.magnitude ?? 1` (1836); `debit = |complaintStandingDelta(kind, magnitude)|`, `costCents = max(100, debit*100)` (1837-1838); cash debit to `repairs` (1849-1855); `standingRestored = min(12, debit)` (1856); `mirrorNeighbourStanding(..., +standingRestored, ...)` (1857-1862); consumes the record and notice (1863-1869); emits `NOTICE-COMPLAINT-RESPONDED-<id>` code `COMPLAINT_RESPONDED` (1870-1884). | source-verified |
| Engine mutation | `mirrorNeighbourStanding` (`registry/community.ts:162-174`) writes `adjustNeighbourStanding` and `recordCommunityReputation` together. `consumeComplaintRecord` (`community.ts:671-695`) removes the record so standing cannot be restored twice. | source-verified |
| Scheduler / Night caller | Complaint notices originate at spray completion (`crop-interventions.ts:412-434`) and at Night (`community.ts#applyCommunityComplaintEvents` 1638-1737 via `finance-system.ts:159`). `respond_to_complaint` itself is a synchronous tool call; no Night dependency. | source-verified |
| Persisted state / invariants | `neighbours[].standing`, `complaintRecords`, `notices`, `reputation`, `ledger`, `extendedSystems.foodBank`. Invariants: `assertCommunity` and `assertFoodBankIntake` (`invariants-community.ts:17-66,75-136`), `assertStandingReloadRoundTrip` (`invariants-standing-reload.ts:22-96`) — both called by `invariants.ts:191-195`. | source-verified |
| Observation / alert | `communityAlerts` (`community.ts:1739-1764`) names `respond_to_complaint` as the enabling tool on every complaint notice; `complaintChain` (1424-1498) publishes persisted kind/source/delta; `communityReport` publishes band, complaints and donated points. | source-verified |
| Ledger / NAV settlement | Mitigation posts `repairs` debit / `cash` credit (`registry/community.ts:1849-1855`); restored standing raises `scoring.ts` standing bucket at 400c/point (629-653). For a genuine complaint this is a priced repair; for a notice-only investigated alarm it is a NAV mint (NSC-11). | source-verified |
| Exact symbols | `registry/community.ts#respond_to_complaint` 1778-1897, `#mirrorNeighbourStanding` 162-174; `community.ts#consumeComplaintRecord` 671-695, `#complaintKindForNotice` 728-740, `#isComplaintNoticeCode` 718-722, `#applySecurityAlarmInvestigationEffect` 1411-1422, `#applySecurityNightComplaints` 1581-1631, `#communityAlerts` 1739-1764. | source-verified |

## Notice-only standing mint (source-derived impossibility proof)

`applySecurityNightComplaints` handles an **investigated** alarm by calling `applySecurityAlarmInvestigationEffect`, which *raises* standing by `SECURITY_ALARM_INVESTIGATION_STANDING_DELTA = +2` (`community.ts:47,1411-1422`) and emits a notice with code `SECURITY_ALARM_COMPLAINT` and id `NOTICE-SECURITY-ALARM-RESOLVED-<alarmId>-<year>-<day>` (1593, 1621). It writes **no** `ComplaintRecord`. `isComplaintNoticeCode('SECURITY_ALARM_COMPLAINT')` is true (701-722), and `respond_to_complaint` accepts a notice when `record === undefined` (`registry/community.ts:1783-1791`). It then derives `kind='trespass'`, `magnitude=1`, `debit ≈ 12`, charges `≈1,200c`, and restores `+12` standing. At `400c/point` that is `+4,800c` NAV for `1,200c` cash — a positive, repeatable standing/NAV mint that the documented "answer a real complaint" path does not justify. This is arithmetic over current source constants, **not** a runtime probe.

## Gates

| Gate | Result | Notes |
|---|---|---|
| Exposed | PASS | `respond_to_complaint` visible; enabling tool named on every complaint alert. |
| Reachable | PASS | Real complaints arise from spray completion and Night chains; the exploit notice arises from investigated alarms. |
| Executed | PASS | Mitigation cash posts and record/notice are consumed once. |
| Effective | **FAIL** | Standing restoration is uncoupled from an actual prior debit for notice-only complaints (NSC-11). |
| Observable and recoverable | PASS | Complaint count, band, kind and `respond_to_complaint` are disclosed. |
| Settled and durable | PASS | Standing, reputation and receipts survive Night and year rollover; snapshot reload invariant. |
| Repeatable and economical | **FAIL** | One investigated-alarm notice buys +12 standing for 1,200c; re-raisable alarms make it repeatable (NSC-11). |

## Year boundary and season scope (source-verified)

Standing is a field of `FarmState.neighbours`; the day-365 rollover advances `clock.yearIndex` without resetting neighbours (`clock.ts#advancePhase`), and `assertStandingReloadRoundTrip` verifies standing, multiplier and reputation keys survive snapshot write/parse. Food-bank history survives the Night reset (`community.ts#resetFoodBankIntake`). Therefore a **second crop year inside one run** starts from persisted standing. A new benchmark *attempt* intentionally calls `buildStartingState` with fresh neighbours at standing 50 (`scenario.ts:752-765,811-814`); cross-attempt carry-over is not part of the benchmark contract and is not claimed here.

## Evidence matrix

| Claim | Source symbol / location | Class | Verdict |
|---|---|---|---|
| Mitigation posts cash and restores standing | `registry/community.ts#respond_to_complaint` 1837-1862 | source-verified | confirmed |
| Record/notice consumed once | `community.ts#consumeComplaintRecord`, `registry/community.ts:1863-1869` | source-verified | confirmed |
| Standing survives reload and year boundary | `invariants-standing-reload.ts#assertStandingReloadRoundTrip`, `clock.ts#advancePhase` | source-verified | confirmed |
| Restoration always follows a real debit | `community.ts#applySecurityAlarmInvestigationEffect` 1411-1422 vs `registry/community.ts:1783-1856` | source-verified | **not confirmed — NSC-11** |
| Runtime standing delta on seed 3 | — | runtime-probed | **not re-probed** |
