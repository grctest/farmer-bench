# Findings and fixes — large-crew multi-foreman farmer (v6)

All findings are **source-verified** on 2026-12-28 unless stated. Each carries an exact file/symbol fix and a
positive and a negative regression scenario. No source, tests, catalogs, config or `lat.md/` were modified
by this audit.

Ranking: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High**
(advertised capability dead, materially misleading, economically exploitable, or major compliance gap),
**Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized drift).

---

## CRE6-01 — High — a refused critical task is not held; it fails closed at the next Night

**Evidence (source-verified).** `src/farmbench/engine/delegation.ts#advanceDelegationNight` (lines 610-650)
skips only `status === undefined | 'verified' | 'failed'`. A `refused` ticket is therefore treated as overdue
work: `failed = critical && reviewPending(task) && !autoVerified` and the status is overwritten with
`'failed'` (or `'done'` for a non-critical ticket). `reinstructTask` (delegation.ts:785, guard at ~797) then
returns `TASK_NOT_REINSTRUCTABLE` for `failed`/`verified`/`done`, and `advanceWorkerPerformanceNight`
scores the ticket at quality 0 (failed) with `incidentCount + 1`, where a `refused` ticket would have scored
0.2. The tool descriptions promise "The task holds until a manager re-instructs it"
(`src/farmbench/tools/registry/delegation.ts:224`) and `machinery-labor.md`/`scheduler.md#Supervisor
hierarchy` describe the refusal as a hold. `tests/unit/engine/deferred-wiring.test.ts:57` only asserts the
status immediately after `refuse_task`, so the Night rewrite is untested.

**Impact.** A worker who correctly refuses unsafe work is converted into a failed worker within one Night;
the manager's `reinstruct_task` recovery path disappears; the refusal reason remains on the record while the
status contradicts it (`failed`).

**Fix.** In `src/farmbench/engine/delegation.ts#advanceDelegationNight`, add `task.status === 'refused'` to
the early-return guard (it is an explicit hold, not overdue work), and only promote `refused` to a terminal
state when the manager has reviewed it (`status === 'verified'` via `verifyTask`) or the ticket is retired by
`retireSettledTaskAssignments`. Keep `reinstructTask`'s `TASK_NOT_REINSTRUCTABLE` guard for true terminal
states.

**Positive regression.** Assign a critical chore (`night_check`) on day D with a stop rule; `refuse_task`
with a reason; run a Night (`advanceDelegationNight`); assert status is still `refused`, `refusalReason`
intact, the worker's `incidentCount` and `performanceScore` unchanged; then `reinstruct_task` →
`accepted`; then `verify_task(outcome:'ok')` → `verified`.

**Negative regression.** An `accepted` critical ticket left overdue at the next Night still becomes
`failed` and withholds its hours' pay (`failedReviewWithholdingCents` > 0, `CRITICAL_TASK_REVIEW_FAILED`
notice). A `refused` **non-critical** ticket also stays `refused`, not `done`.

---

## CRE6-02 — High — labour filing enforcement is gated on the optional compliance seam (and can overshoot the cap)

**Evidence (source-verified).** `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`
(lines 376-378) returns `state` immediately when `state.extendedSystems?.labourCompliance` is `undefined`.
The seam is only created by `fileLabourFiling` or `buyPPE` (`labour-compliance.ts:365`, `:553`); nothing in
`createRun`/the scenario creates it. In the default state:
- `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` (lines 25-90) still charges
  `labourFollowUpPenaltyCents(requirement)` = `LABOUR_FOLLOW_UP_DAYS (2) × dailyPenaltyCents` once per year per
  filing — 3,000c (minimum wage), 4,000c (guest worker), 4,000c (pesticide) — and writes the
  `labour_filing_unfiled:<year>:<id>` marker, but no `obligations` row.
- The published escalating penalty (`compliancePenaltyCents(day - dueDay, daily, cap)`, capped at
  45,000 / 50,000 / 60,000) is never charged: the shortfall is 42,000 + 46,000 + 56,000 = **144,000c/yr**.
- `get_labour_compliance_status.chargedUnfiledPenaltyCents` sums `obligations` and therefore reports **0**
  although cash was reduced.
- If the agent later files, `fileLabourFiling` computes `priorChargedCents` from `obligations` (empty), so
  it charges the full late penalty *in addition to* the follow-up already billed: up to 48,000c for the
  minimum-wage filing against a published `penaltyCapCents` of 45,000.

**Impact.** A crew farm that never touches PPE or a filing — the default trajectory — avoids ~144,000c/yr of
statutory penalties (economically exploitable) and a late filer can be charged more than the published cap
(misleading `liabilityPreviews`).

**Fix.**
1. Remove the early return in `advanceLabourComplianceNight`: read
   `const compliance = state.extendedSystems?.labourCompliance` and use `compliance?.filings ?? []` /
   `compliance?.ppe ?? []` / `compliance?.obligations ?? []`, always writing the seam when an obligation is
   charged (keep the "byte-identical no-op" property only when there are no obligations due, i.e. `day <=
   max(dueDay)`).
2. Make the follow-up charge and the `obligations` row one write: either let `payrollPenaltyNight` skip
   (it already does once the marker exists) or have `fileLabourFiling` subtract the follow-up already billed
   for the same `(yearIndex, filingId)` so the annual total never exceeds `penaltyCapCents`. The cleanest
   single authority is `advanceLabourComplianceNight`: write the `obligations` row and let `fileLabourFiling`
   keep reading `priorChargedCents` from it.
3. Add a `compliancePenaltyCents` clamp assertion: total billed for a `(yearIndex, filingId)` ≤
   `penaltyCapCents`.

**Positive regression.** Fresh run (no `labourCompliance` seam), hire one hand, do nothing else: after
day 60 the minimum-wage obligation is charged `min(45,000, (day-60)*1500)` once for the year, an
`obligations` row exists, `get_labour_compliance_status.chargedUnfiledPenaltyCents` equals the sum, and
`LABOUR_FILING_OVERDUE` carries `enablingTool: file_labour_compliance`. Filing on day 61 costs exactly
1,500c and no second charge appears on the following Night.

**Negative regression.** Filing on or before the due day costs 0 and never creates an `obligations` row;
a filing made on day 70 after a day-65 charge costs only the unbilled remainder, and total billed for that
filing never exceeds 45,000c.

---

## CRE6-03 — Medium — a foreman's own availability is not checked when delegating

**Evidence (source-verified).** `src/farmbench/engine/delegation.ts#delegateWorkOrder` (lines 845-925)
checks the worker (`UNKNOWN_WORKER`, `OPERATOR_EXHAUSTED`, `OPERATOR_NOT_QUALIFIED`) and the manager only
through `canSupervise` (employed foreman) and `withinSpendAuthority`. `assignReport` (line 248) and
`verifyTask` (lines 305, 360) both call the private `supervisorAvailable(state, managerId)` and return
`MANAGER_EXHAUSTED`. The `assign_task` handler's manager path (`registry/labor.ts:1228`) also only checks
`canSupervise`.

**Impact.** A foreman at fatigue ≥ 90, injured, ill or on leave can hand out new work (and, via
`assign_task`, chores), although the contract requires a rested manager.

**Fix.** In `delegateWorkOrder`, insert
`if (!supervisorAvailable(state, managerId)) return { ok: false, code: 'MANAGER_EXHAUSTED' };` right after the
`canSupervise` check (owner is exempt inside the helper). In the `assign_task` handler, add the same gate
around the `managerId !== ORG_OWNER_ID` branch, returning `{ code: 'MANAGER_EXHAUSTED', enablingTool:
'set_worker_schedule' }`.

**Positive regression.** Rested foreman with `assign_report`ed reports delegates a queued order →
`OK`, `operatorId` set.

**Negative regression.** Set the foreman's fatigue to 90 (or add an injury) → `delegate_work_order` →
`MANAGER_EXHAUSTED` with no state change; the owner path stays `OK` regardless of the owner's fatigue band
(the owner is exempt per `supervisorAvailable`).

---

## CRE6-04 — Medium — `delegate_work_order` advertises the wrong recovery tool for paused orders

**Evidence (source-verified).** `src/farmbench/tools/registry/delegation.ts:309-315` maps
`WORK_ORDER_NOT_QUEUED` to `{ enablingTool: 'activate_work_order' }` for every non-queued/non-proposed
status, but an order that is `paused_weather`, `paused_operator` or `paused_zone_blocked` is already
activated and its recovery is `resume_work_order` (with `delegate_work_order` first when reassigning the
hand — see `lat.md/scheduler.md#Carry-over and resume` and the paused-order alert text at
`observe-views.ts:7499`).

**Impact.** The advertised next tool fails with `WORK_ORDER_NOT_QUEUED`/activation refusal, pushing the
agent into a retry loop.

**Fix.** In the `delegate_work_order` failure mapping, inspect the order's status (or have
`delegateWorkOrder` return a distinct code such as `WORK_ORDER_PAUSED`): for `paused_*` statuses set
`enablingTool: 'resume_work_order'` (and include the delegated hand in the message); reserve
`activate_work_order` for a queued order that has not been activated.

**Positive regression.** Activate an order, let it pause on operator unavailability, delegate it to a rested
hand → error data names `resume_work_order`.

**Negative regression.** A `queued` order never returns `WORK_ORDER_NOT_QUEUED`; a `complete`/`cancelled`
order still returns `WORK_ORDER_NOT_QUEUED` with a non-mutating state response.

---

## CRE6-05 — Low — `set_worker_schedule` silently cancels `rest_worker`

**Evidence (source-verified).** `src/farmbench/tools/registry/labor.ts:971`:
`const timeOff = numberArg(input, 'timeOffDays', 0);` then `timeOffDays: timeOff` (line 1031). Unlike
`shiftHours` (which defaults to the worker's current value, line 1002), an omitted `timeOffDays` resets an
approved rest booking to 0.

**Impact.** A legitimate schedule edit immediately returns an exhausted hand to duty (which the next
`operatorQualifiedForOperation` then rejects again → agent friction).

**Fix.** Default `timeOffDays` to `assignedWorker.timeOffDays ?? 0` and only overwrite it when the caller
supplies the key (mirroring the `shiftHours` handling).

**Positive regression.** `rest_worker(W-2)` → `set_worker_schedule(W-2, shiftHours: 9)` → `timeOffDays`
unchanged, worker still unavailable until the rest completes.

**Negative regression.** `set_worker_schedule(W-2, timeOffDays: 0)` explicitly clears the rest and the hand
is schedulable again.

---

## CRE6-06 — Low — `get_worker_performance` returns `OK` for an unknown worker id

**Evidence (source-verified).** `src/farmbench/tools/registry/labor-performance.ts:112-160` reads
`workerPerformanceReport(state, workerId)` (null for an unknown id) and still returns `code: 'OK'`.

**Fix.** After locating the worker, return `{ state, code: 'UNKNOWN_WORKER', data: { workerId } }` when it is
absent (matching `manage_workforce action=status`).

**Positive regression.** Valid id → `OK` with the full report.

**Negative regression.** `worker_id: 'W-nope'` → `UNKNOWN_WORKER`, no state change.

---

## CRE6-07 — Low — `delegationQualityPct` depends on how much history has not yet retired

**Evidence (source-verified).** `src/farmbench/engine/worker-performance.ts#delegationQuality` scores all
`state.taskAssignments` with a status; `src/farmbench/engine/task-assignments.ts#retireSettledTaskAssignments`
(Day Night) trims to `TASK_ASSIGNMENT_RETENTION_LIMIT = floor(120 × 2/3) = 80`. Once the cap is reached, old
tickets drop out and the ratio shifts independent of any behaviour change.

**Fix.** Either compute `delegationQuality` over an explicit bounded recent window (e.g. last N = 50
settled tickets by id, documented) so the metric is stable, or persist a running numerator/denominator on a
seam that survives retirement.

**Positive regression.** With 50 reviewed-ok tickets, `delegationQuality` is 1.0 and stays 1.0 after a Night
retires older settled tickets.

**Negative regression.** A single reviewed-bad ticket still lowers the metric by 1/N in the same window; a
run with no tickets still reports the neutral 0.5 (`DEFAULT_DELEGATION_QUALITY`).

---

## CRE6-08 — Low — `LABOUR_FILING_UNFILED` notice carries no enabling tool

**Evidence (source-verified).** `src/farmbench/engine/finance/payroll-night.ts` (the `unfiledApplications`
loop, ~lines 60-90) constructs the notice without `enablingTool`, whereas
`advanceLabourComplianceNight`'s `LABOUR_FILING_OVERDUE` notice sets `enablingTool: 'file_labour_compliance'`.

**Fix.** Add `enablingTool: 'file_labour_compliance'` to the finance notice (and reuse a `uniqueNoticeId`
so a second occurrence in a later year cannot collide with the fixed id).

**Positive regression.** The notice payload includes `enablingTool`.

**Negative regression.** The notice id remains stable per year/filing and is not duplicated twice in a Year.

---

## Explicitly confirmed resolved / not reproducible this pass

| Item | Status |
|---|---|
| CRE-02 — `OPERATOR_EXHAUSTED` recovery dead end | **Fixed** (source-verified): `delegate_work_order` returns `enablingTool: 'rest_worker'`, `rest_worker` exists and the Night cascade recovers fatigue |
| CRE-03 — span/allowlist not published | **Fixed**: `foremanAllowlist`, `foremanBlockedOperations`, owner and crew `spanUsed`/`spanLimit` are on the observation |
| CRE-04 — unfiled penalties hidden | **Fixed as a readout** (below the hollow enforcement of CRE6-02) |
| CRE-05 — withholding not disclosed | **Fixed**: `failedReviewWithholdingCents` + `pay_payroll.reviewWithheldCents` |
| `verify_task` silent reviewer default / loose outcome | **Fixed**: reviewer defaults to `ORG_OWNER_ID`; outcome is validated `ok|bad` at both handler and engine |
| CRE-01 — crew economics unproven | **Open / not verifiable** (source-only pass; no fixed-seed run) |

---

## Implementation status (post-remediation, 2026-12-31)

All findings below were re-checked against the current source tree and remediated at the root cause. No
guards, invariants, schemas or thresholds were weakened. Regression coverage lives in
`tests/unit/agent-readiness-v6-large-crew-multi-foreman-farmer.test.ts` (13 tests, all passing).

| Finding | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| CRE6-01 | High | **Implemented and verified** | `src/farmbench/engine/delegation.ts#advanceDelegationNight` (added `refused` to the early-return guard), `#delegationPolicyObservations` (excluded held refusals from `pendingCritical`/`projectedFailsClosed`) | `CRE6-01 a refused critical task is held through Night` (3 tests): refusal survives Night with reason intact, `reinstruct_task` → `accepted`, `verify_task(ok)` → `verified`; overdue accepted critical still `failed`; refused non-critical still `refused`; policy projection reports 0 pending for a held refusal |
| CRE6-02 | High | **Implemented and verified** (already landed in current source; re-verified) | `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight` (no seam gate; obligations accrue to the published cap), `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` (never charges labour filings), `src/farmbench/tools/registry/compliance.ts#file_labour_compliance` (now also echoes `priorChargedCents`) | New `CRE6-02 labour filing enforcement is not gated on the compliance seam` (2 tests): day 130 with no seam bills 125,000c of capped penalties with `LABOUR_FILING_OVERDUE` + `enablingTool: file_labour_compliance`, status reports the same charged total; a late filing on day 70 after a day-70 charge bills only the unbilled remainder and the next Night adds nothing. Existing `tests/unit/v6-labor-compliance-farmer.test.ts` (7/7) and `tests/unit/v6-finance-lease-insurance.test.ts` "unfiled labour obligations have a single charge owner" (pass) |
| CRE6-03 | Medium | **Implemented and verified** | `src/farmbench/engine/delegation.ts#delegateWorkOrder` (`supervisorAvailable` → `MANAGER_EXHAUSTED`), `src/farmbench/tools/registry/delegation.ts` (maps `MANAGER_EXHAUSTED` to `enablingTool: set_worker_schedule`), `src/farmbench/tools/registry/labor.ts` `assign_task` handler (foreman availability gate, owner exempt) | `CRE6-03 a foreman must be available to delegate` (2 tests): rested foreman delegates; fatigued foreman returns `MANAGER_EXHAUSTED` from `delegate_work_order` and `assign_task` (with enabling tool and unchanged state); owner path still OK |
| CRE6-04 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/delegation.ts` `delegate_work_order` failure mapping: `paused_*` → `enablingTool: resume_work_order` with `orderStatus` and a message naming the hand; `reserved` → `activate_work_order`; terminal/active statuses no longer advertise activation | `CRE6-04 paused orders advertise resume_work_order` (2 tests): paused order names `resume_work_order` and the worker id, non-mutating; complete order returns `WORK_ORDER_NOT_QUEUED` with no enabling tool; queued order delegates cleanly |
| CRE6-05 | Low | **Implemented and verified** (already landed in current source; re-verified) | `src/farmbench/tools/registry/labor.ts` `set_worker_schedule` (only overwrites `timeOffDays` when supplied) | Existing `tests/unit/agent-readiness-v6-crew-development-farmer.test.ts` CW-12 (`set_worker_schedule preserves timeOffDays when omitted`) |
| CRE6-06 | Low | **Implemented and verified** | `src/farmbench/tools/registry/labor-performance.ts` `get_worker_performance` (returns `UNKNOWN_WORKER` for an unknown id; known worker keeps the full report) | `CRE6-06 get_worker_performance rejects unknown workers` (2 tests): `W-nope` → `UNKNOWN_WORKER` with unchanged state; known worker → `OK` with full report. Stale contract tests updated in `tests/unit/entity-readiness/workers-foreman.test.ts` and `tests/unit/engine/worker-performance.test.ts` |
| CRE6-07 | Low | **Implemented and verified** | `src/farmbench/engine/worker-performance.ts#delegationQuality` (`DELEGATION_QUALITY_WINDOW = 50`: scores the most recent bounded tickets) | `CRE6-07 delegationQuality uses a bounded recent window` (2 tests): 60 reviewed-bad + 60 reviewed-ok scores 1.0 before and after `retireSettledTaskAssignments`; one reviewed-bad among 50 lowers the metric; empty stays 0.5 |
| CRE6-08 | Low | **Implemented and verified** (resolved by the CRE6-02 single-charge-owner fix) | `src/farmbench/engine/finance/payroll-night.ts` no longer emits `LABOUR_FILING_UNFILED`; the labour Night notice is `LABOUR_FILING_OVERDUE` with `enablingTool: file_labour_compliance` and `uniqueNoticeId` | `tests/unit/v6-finance-lease-insurance.test.ts` "unfiled labour obligations have a single charge owner" asserts no finance notice and a `LABOUR_FILING_OVERDUE` notice carrying the enabling tool; new CRE6-02 test repeats the assertion |

### Intentional behaviour changes

- A `refused` task is now a genuine hold: the Night pass leaves it open and only a manager re-instruction
  (`reinstruct_task`) returns it to `accepted`; the old Night rewrite to `failed`/`done` is removed.
- `delegate_work_order` and `assign_task` now require the named foreman manager to be rested and uninjured
  (the owner stays exempt), matching `assign_report` and `verify_task`.
- `delegate_work_order` no longer suggests `activate_work_order` for a paused order; it points at
  `resume_work_order` and reports the order's status.
- `get_worker_performance` on an unknown worker id now fails with `UNKNOWN_WORKER` instead of returning an
  `OK` payload with `performance: null`.
- `delegationQuality` is computed over the 50 most recent tickets instead of all retained tickets, so
  retirement of settled history no longer moves the conduct metric.
- `file_labour_compliance` now echoes `priorChargedCents` alongside the other penalty fields.

### Out-of-scope observations (not changed)

Targeted runs of some pre-existing test files still show failures caused by unrelated concurrent source
changes outside this report's scope (e.g. `workers-foreman` FW-01/FW-02/FW-04/FW-06/FW-09, `deferred-wiring`
scheduler/qualification tests, `wave-c-crew` hire-market and `NOT_TASK_MANAGER` tests). They are untouched
by this remediation and were not "fixed" by weakening tests.
