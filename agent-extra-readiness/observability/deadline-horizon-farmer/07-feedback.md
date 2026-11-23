# Stage 7 — Feedback

## Question

Once an obligation is discharged, does the deadline slice update?

## Intended contract (docs)

`lat.md/tools.md#Observations:21-23` promises the compact view exposes current farm truth (including `pendingInputs` for undelivered orders). `src/farmbench/engine/observe.ts#buildObservation:667` rebuilds from state each round, and the `OBSERVATION_CACHE` (`:53-55`) keys on state identity, so any recorded action should remove or mark its deadline. Compliance and labour deadlines implement this pattern (`observe.ts:1828-1859`).

## What works

- Compliance filing deadlines disappear once filed: `namedDeadlines:1828-1839` skips a requirement when `complianceFiledDay(applications, requirement.id) !== null`.
- Labour filing deadlines disappear once filed (`:1840-1859`), and the safety-inspection deadline is gated on `safetyDone` (`:1870-1882`).
- `get_lease_status` does reflect the filed notice: `noticeFiledDay` moved from `null` to `126` in the `feedback.ts` probe, so the *status tool* has the feedback even though the slice does not.

## What is broken or missing for an AI agent

- **The lease-notice deadline never clears after the action.** `namedDeadlines:1784-1792` pushes `lease_notice` and `lease_renewal` for every non-terminated agreement unconditionally — it never inspects `programsState.applications` for `lease_notice:<leaseId>:<day>`. The `feedback.ts` probe on day 126:
  - before the action: `leaseNoticeBefore: [{id:'lease:home_place_40:notice', daysUntil:59, enablingTool:null}]`
  - after `give_lease_notice` returned `ok:true` with `filedDay:126`, `timely:true`: `leaseNoticeAfter: [{id:'lease:home_place_40:notice', daysUntil:59, enablingTool:null}]` — **byte-for-byte unchanged**.
  - The lease only terminates at the day-185 renewal (`lease-engine.ts:1127-1134`), so a successful, timely notice leaves a stale "deadline" in the slice for roughly 60 more days.
- **Insurance policy deadlines have no satisfied state.** `observe.ts:1738-1760` pushes `sales_closing`, `acreage_report` and `premium_due` from policy fields without checking whether the acreage report was filed (`file_acreage_report`) or the premium paid (`insuranceBillingNight` settles nightly). The `action3.ts` trace shows these appearing at 56/36/5 days out and persisting; the slice cannot tell the agent the step is done.
- Because the near-term half of the slice has no lower bound (Stage 3), a discharged payable that was never removed from `state.obligations` would also linger with a negative `daysUntil` rather than disappearing.

## Impact

The agent cannot use the deadline slice as a completion signal. It must call a second tool (`get_lease_status`) to learn what it already did, spending rounds and risking duplicate actions — the exact "notice-only / advisory record" failure the lens treats as a finding.

## Fix

In the lease loop of `namedDeadlines`, skip the `notice`/`renewal` push when a `lease_notice:<leaseId>:<day>` entry exists with `day <= noticeDay`; alternatively add a `status:'satisfied'` field to `DeadlineObservation` and have `buildObservation` drop satisfied deadlines. Apply the same "done" check to `acreage_report` (filed acreage report) and `premium_due` (settled premium) using existing state seams. Add a seed-1 probe asserting the lease-notice deadline disappears immediately after `give_lease_notice`.

## Evidence citations

`--seed 1` probes `feedback.ts` (`GIVE.leaseNoticeBefore === GIVE.leaseNoticeAfter`, `noticeFiledDay:[126]`), `action3.ts` (`A_NOTICE`, `A_SETTLE`), `trace.ts` (named-kind counts); `src/farmbench/engine/observe.ts#namedDeadlines:1784-1800`, `:1738-1760`, `:1828-1882`, `#OBSERVATION_CACHE:53-55`; `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay:1127-1134`; `lat.md/tools.md#Observations:19-25`.
