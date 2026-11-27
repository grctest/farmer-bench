# Findings and fixes — paused-TTL / overdue-bump bounds

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/script probe that produced the observed result. Probe outputs are summarized in [README.md](README.md) and the eight stage docs. No source, test, or `lat.md/` file was modified by this audit.

---

## F1 — High: the 21-day TTL is enforced only for `paused_operator`; weather/zone-blocked pauses exceed the cap and complete

**File/symbol:** `src/farmbench/engine/scheduler/index.ts:1029-1036` gates the TTL cancel on `carried.status === 'paused_operator'` (`:1030`) and `completedClock.day - carried.pausedDay >= AUTO_CANCEL_PAUSED_DAYS` (`:1032`). `src/farmbench/engine/scheduler/carry-over.ts#isPaused:145-152` covers `paused_weather` and `paused_zone_blocked` too, and `#autoResumeDecision:343-350` documents the cap for every paused order. `index.ts:1047` then releases the stale machine and `runScheduler` (`:1140`) auto-resumes weather pauses.

**Live-caller chain:** `runTick` (`engine/tick.ts:92`) → `createSchedulerSystem.run` (`index.ts:981`) → night carry-over block (`:1014`) → TTL branch (`:1029-1036`). Weather re-activation: `runScheduler:245` → `resumeWeatherPausedOrders:286`.

**`--seed 1` probe:** `probe-ops13b.ts` `weatherTTL` — a `paused_weather` order with `pausedDay:-24` (age 25) and released machine: `get_work_order_resume` returned `{action:'cancel', decisionCode:'WEATHER_WINDOW_CLOSED', reason:'paused 25 days, past the 21-day cap'}`; after one night the state was `{status:'complete', pausedDay:null}`. It resumed and executed rather than cancelling.

**Impact:** the documented "hard cap" (`carry-over.ts:19`) and `lat.md/scheduler.md#Carry-over and resume:41` are false for two of the three pause kinds. An agent that lets a weather pause age past the TTL sees it complete instead of cancel, so it cannot rely on the bound at all.

**Fix:** (1) in `index.ts:1029-1036`, apply the TTL to every `isPaused` order (drop the operator-only gate) and make `resumeWeatherPausedOrders` check `pausedDay` before resuming; (2) route the cancel through `autoResumeDecision` (F3) so all pause kinds share one policy; (3) add a seed-1 regression asserting a 25-day weather pause ends `cancelled`, not `complete`.

---

## F2 — High: two disagreeing TTL boundaries — live night pass cancels at `>= 21`, documented decision at `> 21`

**File/symbol:** `src/farmbench/engine/scheduler/index.ts:1032` uses `>= AUTO_CANCEL_PAUSED_DAYS` (cancel at age 21); `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:343` uses `daysPaused > AUTO_CANCEL_PAUSED_DAYS` (cancel at age 22). The constant's own comment `carry-over.ts:19` says "paused longer than this," which implies `>`.

**Live-caller chain:** night path `index.ts:1032` (state-mutating) vs read/telemetry path `tools/registry/scheduler.ts:898` (`get_work_order_resume`) and `index.ts:1098` (`autoResumePlan` → `carry-over.ts:393`), both of which call `autoResumeDecision`.

**`--seed 1` probe:** `probe-ops13.ts` `ttlBoundaryOperator`: ages 19/20 → `paused_operator`; age 21 → `cancelled/stale_paused_order`; ages 22/23 → cancelled. Same probe `autoResumeDecision`: age 21 → `resume`, age 22 → `cancel`. So a 21-day pause is cancelled by the night pass while the published decision says it may resume.

**Impact:** the exact boundary the lens asks about ("at `AUTO_CANCEL_PAUSED_DAYS`, cancel at the bound and not before") has two answers. The agent's read tool and the mutating scheduler disagree by one day, so it cannot plan around the cap.

**Fix:** pick one boundary and use it everywhere. Either change `index.ts:1032` to `> AUTO_CANCEL_PAUSED_DAYS` (matching the doc and `autoResumeDecision`) or change `carry-over.ts:343` to `>=` and update the doc comment at `:19`; then delete the private TTL check in favour of a single `autoResumeDecision` call. Add a boundary test at ages 20/21/22.

---

## F3 — High: `autoResumeDecision`'s cancel is advisory — the night plan is telemetry-only and `resume_work_order` does not mutate state or book sunk cost

**File/symbol:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision:343-358` returns `{action:'cancel', code:'WEATHER_WINDOW_CLOSED', sunkCostCents}`; `#autoResumePlan:387-395` builds decisions. `src/farmbench/engine/scheduler/index.ts:1098-1107` consumes the plan only to count `plannedResumes`, written to `resumeTelemetry` at `:1114-1116` — no `cancelWorkOrder` from the plan. `src/farmbench/tools/registry/scheduler.ts#resume_work_order:1035-1047` returns the cancel as a rejection envelope with the unchanged `state`. A `src/`-wide search finds `sunkCostCents` only in `carry-over.ts:337-349` and tool response echoes (`scheduler.ts:913-914,1043-1045`), never in a `postLedgerEntry`.

**Live-caller chain:** `runTick:92` → `createSchedulerSystem.run:981` → `autoResumePlan` (`index.ts:1098`) → decision (`carry-over.ts:393`) → telemetry count (`index.ts:1105-1116`). Tool chain: dispatcher `invokeTool` → `resume_work_order:1029` → `autoResumeDecision:351`. Actual state cancels are separate: `index.ts:1035` (`stale_paused_order`) and `:1060` (`overdue_window_closed`).

**`--seed 1` probe:** inline probe — `resume_work_order` on a 25-day paused order → `{ok:false, code:'WEATHER_WINDOW_CLOSED', data:{action:'cancel', sunkCostCents:0}}`, status stays `paused_operator`, ledger postings `1 → 1`. `probe-ops13b.ts` `weatherTTL`: read says cancel, state later becomes `complete`.

**Impact:** `lat.md/scheduler.md#Carry-over and resume:41` promises "a closed window cancels with a sunk-cost booking." Neither half happens through the documented state machine. The decision is a read-out, not a policy enforcement point.

**Fix:** (1) in the night block, iterate `autoResumePlan` and apply each decision — `resumeWorkOrder` for `resume`, `cancelWorkOrder(order, decision.code)` plus `postLedgerEntry(decision.sunkCostCents)` for `cancel`, a reason notice for `hold`; replace hardcoded `windowOpen:true` (`index.ts:1100`); (2) in `resume_work_order:1035-1047`, execute the cancel instead of echoing it; (3) add a regression asserting terminal status and a posted ledger entry after a closed-window decision.

---

## F4 — Medium: day counters and bump budget are absent from the compact briefing; only a raw dump exposes them

**File/symbol:** `src/farmbench/engine/observe.ts#WorkOrderObservation:384-398` omits `pausedDay`, `overdueBumps`, `resumeConditions`, `stale`; the projection at `:1583-1605` copies 13 fields. `get_work_orders` (`tools/registry/observe.ts:366-388`) returns the full record, and `get_action_capacity` (`tools/registry/scheduler.ts:190-204`) publishes `pausedDay` + advisory `predictedClearTick`.

**Live-caller chain:** `buildObservation` (`observe.ts:667`) ← `get_observation` (`tools/registry/observe.ts`) ← dispatcher; `get_work_orders` and `get_action_capacity` are separate read tools in the same registry.

**`--seed 1` probe:** `probe-ops13b.ts` `orientation` — `observationWorkOrderKeys` = 13 keys with no `pausedDay`/`overdueBumps`/`resumeConditions`/`stale`; `getWorkOrdersFirstKeys` includes all of them.

**Impact:** the prompt's stage-1/stage-4 question ("do the day counters and pending bump surface so the agent can act before the TTL cancels?") is only partially met: the agent must spend an extra raw-dump call. The briefing's alerts quote `priority`/`dueDay` (`observe.ts:1638-1642`) but never pause age or remaining bump budget.

**Fix:** add `pausedDay`, `overdueBumps`, `resumeConditions`, `stale`, and derived `daysUntilTtl`/`bumpsRemaining` to `WorkOrderObservation` and its projection; append those numbers to the queued/paused alert text.

---

## F5 — Medium: published resume-policy helpers are dead or contradict the live decision

**File/symbol:** `src/farmbench/engine/operational-rule-helpers.ts#workOrderResumePriority:8-10` (returns max priority) and `#autoResumeAllowed:13-18` (returns `weather && windowOpen`); `src/farmbench/engine/commercial-helpers.ts#canResumePausedOrder:81` builds a fixed "allowed" probe. All three are re-exported by `public/engine.ts:308,913,352`, plus `public/engine-misc.ts:94,104` and `public/engine-finance.ts:24`.

**Live-caller chain:** `autoResumeAllowed` is called only at `tools/registry/scheduler.ts:890`, the legacy `get_work_order_resume` branch that runs when no `workOrderId` is supplied and trusts caller `windowOpen` (`:889-896`); `workOrderResumePriority` and `canResumePausedOrder` have no callers in `src/` (barrels/manifest only). The real ordering helper is `carry-over.ts#sortPausedOrdersForResume:235-239`, live at `scheduler.ts:415`.

**`--seed 1` probe:** `probe-ops13b.ts` `get_work_order_resume` (no id) would return `{allowed:true}` for weather+windowOpen with no date/cap/gate checks; `autoResumeAllowed('operator', true) === false` contradicts the working operator-pause resume in stage 7.

**Impact:** an agent discovering these through the public API forms a policy the dispatcher does not follow (operator pauses "can never resume," "max priority wins"). This is a published-helper-with-no-live-caller defect the prompt explicitly asks to record.

**Fix:** delete the three helpers and their barrel/manifest exports, or wire them to `autoResumeDecision`/`sortPausedOrdersForResume`; replace `autoResumeAllowed` at `scheduler.ts:890` with a derived decision result and mark any legacy response `advisory:true`.

---

## F6 — Medium: `pause_work_order` can only create operator pauses, and a "breakdown" reason is decorative

**File/symbol:** `src/farmbench/tools/registry/scheduler.ts#pause_work_order:283-324` hard-codes `'operator'` at `:315` and ignores any `kind` argument; `src/farmbench/engine/scheduler/work-orders.ts#pauseWorkOrder:527-550` stamps `pausedDay = clock.day` (`:317` of the tool). Engine weather pauses arise separately at `engine/scheduler/index.ts:389-398`.

**Live-caller chain:** dispatcher `invokeTool` → `pause_work_order:298-322` → `work-orders.ts#pauseWorkOrder:527-550` → status `paused_operator`, `pausedReason` = caller string.

**Evidence (file/symbol + live chain):** because the handler passes the literal `'operator'` at `scheduler.ts:315`, any caller reason string (including `weather` or `machine breakdown`) yields status `paused_operator` with that string as `pausedReason`; a breakdown label does not mark the machine out of service (only the inline breakdown probe that manually set `outOfService` exercised the real gate). `probe-ops13.ts`/`probe-ops13b.ts` confirmed `paused_operator` pauses with reason strings `operator gap` and `machine breakdown`.

**Impact:** the agent cannot enter the `paused_weather`/`paused_zone_blocked` classes the documented auto-resume path acts on, and cannot cause a genuine breakdown through the pause tool. It can only observe engine-created weather pauses.

**Fix:** add a validated `kind` argument and pass it through; either mark the machine out of service when `reason === 'machine breakdown'` or reject that reason with an enabling hint; add `daysUntilTtl` to `get_action_capacity.pausedOrders`.

---

## F7 — Low: documentation claims and omissions misstate the implemented bounds

**File/symbol:** `lat.md/agent-readiness.md:15,83` claim `autoResumeDecision` "has no caller" / "never called by the night scheduler," contradicted by live calls at `tools/registry/scheduler.ts:898,1029` and `engine/scheduler/index.ts:1098` (`carry-over.ts:393`). `lat.md/scheduler.md:41` says "cancel at `OVERDUE_AUTO_CANCEL_DAYS` days" while `carry-over.ts#overdueCancelDue:288` uses `> 21` (first cancel at 22).

**Live-caller chain:** grep over `src/` (section 4 of this audit) found `autoResumeDecision` exported at `public/engine.ts:309`, `public/engine-operations.ts:152`, `api-manifest.json:272`, and called at the three sites above.

**Impact:** an agent or future auditor relying on `lat.md/agent-readiness.md` misclassifies a live helper as dead and reasons about the wrong boundary.

**Fix:** update `lat.md/agent-readiness.md:15,83` to the current implemented state, and state exact boundaries (`>=`/`>`) in `lat.md/scheduler.md#Carry-over and resume`; keep `lat.md/` as a snapshot, not a changelog.

---

## F8 — Low: cancelled orders vanish from the briefing, so the cancel reason is not agent-visible without a raw tool

**File/symbol:** `src/farmbench/engine/observe.ts:1584` filters `TERMINAL_WORK_ORDER_STATUSES` out of `buildObservation`; the stale-pause cancel at `index.ts:1035` emits no notice (unlike the overdue branch at `:1061-1068`).

**Live-caller chain:** `createSchedulerSystem.run:1035` → `cancelWorkOrder` (`work-orders.ts:581-593`) → terminal status → filtered by `buildObservation:1584`.

**`--seed 1` probe:** `probe-ops13.ts` season — order A settled `cancelled/stale_paused_order` at day 23; its reason is only retrievable via `get_work_orders`, not the briefing's `workOrders` slice.

**Impact:** an order disappears from the agent's view with no in-briefing explanation, so the agent cannot learn or audit the TTL from its normal observation.

**Fix:** emit a `STALE_PAUSED_ORDER` notice at `index.ts:1035` with id/day/age/reason, and keep a bounded terminal-order slice (reason + cancel day) in `get_work_orders`/the briefing.

---

## F9 — Low: `AUTO_CANCEL_PAUSED_DAYS` is overloaded as an irrigation-order TTL

**File/symbol:** `src/farmbench/engine/automation.ts:99` computes `ttlTicks = AUTO_CANCEL_PAUSED_DAYS * PHASES_PER_DAY` and uses it to cancel stale `proposed` `irrigate_run` orders (`:100-115`), a different concern from paused-order carry-over. Public exports at `public/engine.ts:259` and `api-manifest.json:9`.

**Live-caller chain:** `runNightAutomations` (automation.ts) ← night branch `index.ts:990-996`; constant imported alongside the scheduler uses.

**Impact:** changing the paused TTL to fix F2 silently changes how long proposed irrigation orders survive; the constant is not a single-purpose policy knob.

**Fix:** introduce a dedicated `PROPOSED_IRRIGATION_TTL_DAYS` constant for `automation.ts:99`, leaving `AUTO_CANCEL_PAUSED_DAYS` scoped to paused orders, and document both in `lat.md/scheduler.md`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | 21-day TTL applies only to `paused_operator`; a 25-day weather pause reads `cancel` but completes |
| F2 | High | Live night TTL cancels at `>=21` (day 21); documented `autoResumeDecision` cancels at `>21` (day 22) |
| F3 | High | `autoResumeDecision` cancel is advisory; night plan is telemetry-only and no sunk cost is ever posted |
| F4 | Medium | `pausedDay`/`overdueBumps`/`resumeConditions`/`stale` hidden from compact observation |
| F5 | Medium | `autoResumeAllowed` contradicts live resume; `workOrderResumePriority`/`canResumePausedOrder` are dead published helpers |
| F6 | Medium | `pause_work_order` makes only operator pauses; breakdown reason is decorative |
| F7 | Low | `lat.md/agent-readiness.md` wrongly says `autoResumeDecision` has no caller; boundary wording imprecise |
| F8 | Low | Cancelled orders filtered from briefing; stale-pause cancel emits no notice |
| F9 | Low | `AUTO_CANCEL_PAUSED_DAYS` reused as irrigation-order TTL; constant overloaded |

**Verified working (not findings):** the overdue nightly bump is bounded at exactly 7 (+1/night to 7, then held with a "bump budget spent" notice); the overdue cancel fires at 22 days with an `OVERDUE_ORDER` notice; the TTL cancels at the bound for operator pauses; and both a still-in-TTL operator pause and a repaired breakdown order resume to `active` through the public tools.
