# Findings and fixes

Re-derived from current source (`src/`) and `lat.md/` on 2026-12-29. All findings are **source-verified**; no runtime probe was executed. Source-derived traces are labelled "trace" and prove reachability/impossibility but not dispatcher success.

Ranking: **Critical / High / Medium / Low**. Each finding has an exact fix and one positive plus one negative regression scenario.

---

## COOP-01 — Critical

**Title:** The Night loop never reaches `applyCoopCallDefault`; an unpaid capital call defers forever.

**Evidence (source-verified):**
- `settleDueCoopCapitalCalls` shifts an unpaid call to `today + 7` unconditionally, including when `deferrals >= COOP_CALL_DEFERRAL_CAP` (`src/farmbench/engine/coop-system.ts:557-611`, `capReached` at `561`, shift/increment at `589-601`).
- `settlementSweepsNight` runs `settleDueCoopCapitalCalls` *before* `settleOverdueCoopCalls` (`src/farmbench/engine/finance/lending-night.ts:163-164`).
- `settleOverdueCoopCalls` requires the call be overdue (`src/farmbench/engine/coop-system.ts:431-441`) and `deferrals > COOP_CALL_DEFERRAL_CAP` (strict `>`, `436`). After the due-date shift it never observes `dueDate <= today`.
- `applyCoopCallDefault` is called only from `settleOverdueCoopCalls` (`coop-system.ts:445`), so the default consequence is dead in production.

**Impact:** the documented default (5% equity write-down, 10 standing dock, recoverable debt key, co-op-failure escalation) never occurs. A cash-poor member holds the call indefinitely, while the tool path reports `DEFERRAL_CAP_REACHED` and tells them to call `coop_capital_call` again.

**Exact fix:**
1. In `src/farmbench/engine/coop-system.ts` `settleDueCoopCapitalCalls`, inside `if (next.finance.cashCents < callCents)` (line 557), replace the cap-only-notice branch with an immediate default:
   ```ts
   if (deferrals >= COOP_CALL_DEFERRAL_CAP) {
     next = applyCoopCallDefault(next, item, clock);
     continue;
   }
   ```
   leaving the existing shift/increment for `deferrals < cap`.
2. In `settleOverdueCoopCalls` (`coop-system.ts:436`) make the comparison `>=` if the ordered-early sweep is retained, and move `settleOverdueCoopCalls` before `settleDueCoopCapitalCalls` in `lending-night.ts:162-164` OR rely on the fix in (1) and delete the overlap.

**Positive regression scenario:** issue the day-30 call for a member with cash `< amountCents`; simulate the Nights 44, 51, 58, 65 (source or fixed-seed dispatcher). Expect exactly one `COOP_CALL_DEFAULT` notice, `extendedSystems.coop.equityCents === before − round(before × 0.05)`, `programsState.funds.coop_call_default_cents > 0`, neighbour/co-op standing `−10`, and no scheduled `coop_capital_call`.

**Negative regression scenario:** same timeline with cash `>= amountCents` on day 44. Expect the call paid (`COOP_CAPITAL_CALL` notice / `NO_OUTSTANDING_CALL` on any later tool call), zero `COOP_CALL_DEFAULT` notices, zero write-down, and standing unchanged. Re-running the same Night twice must not produce a second default.

---

## COOP-02 — High

**Title:** Observation points an agent with an outstanding (not defaulted) call at `pay_coop_call`, which cannot pay it.

**Evidence (source-verified):**
- `src/farmbench/engine/observe.ts:6323-6342` sets `preferredTool = ... dueCall ? 'pay_coop_call' : 'deliver_to_coop'` and `prerequisite = 'fund and pay the scheduled co-op capital call with pay_coop_call'`.
- `pay_coop_call` only handles defaulted debt: with no default marker it returns `NO_DEFAULT` (`src/farmbench/tools/registry/finance.ts:2776-2789`). Paying an outstanding scheduled call is `coop_capital_call` (`finance.ts:2354`).
- `noticeEnablingTool` likewise maps `COOP_CAPITAL_CALL_DEFERRED` and `DEFERRAL_CAP_REACHED` to `coop_capital_call` (`src/farmbench/engine/observe-alerts.ts:5617,5619`), highlighting the mismatch in the observation payload.

**Impact:** the "next enabling tool" disclosure is wrong in the common case (a scheduled, non-defaulted call). An agent following it lands on `NO_DEFAULT` and may stall or take an unintended action.

**Exact fix:** in `src/farmbench/engine/observe.ts` inside the coop block (lines 6323-6343), replace the `dueCall` branch with:
```ts
const preferredTool = defaulted
  ? 'pay_coop_call'
  : cooldownDaysRemaining > 0
    ? 'get_coop_status'
    : dueCall
      ? 'coop_capital_call'
      : 'deliver_to_coop';
```
and change the `dueCall` prerequisite string to "pay the scheduled co-op capital call with coop_capital_call (or defer with defer:true)".

**Positive regression scenario:** state with one scheduled `coop_capital_call`, no default marker, `buildObservation(state).coop.enablingTool === 'coop_capital_call'` and `prerequisite` names `coop_capital_call`.

**Negative regression scenario:** state with `programsState.funds.coop_call_default_cents > 0` still yields `enablingTool === 'pay_coop_call'`; a member with no call and no default yields `'deliver_to_coop'`.

---

## COOP-03 — Medium

**Title:** Deferral count, outstanding call identity and due date are not disclosed by the co-op observation or `get_coop_status`.

**Evidence (source-verified):**
- `buildObservation` coop block emits equity, value, shares, cumulative `capitalCallCents`, delivered/patronized bushels, standing, enabling tool and cooldown — but no outstanding call id, due day, amount, deferral count or cap (`src/farmbench/engine/observe.ts:6346-6372`).
- `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1641-1675`) likewise emits no scheduled-call or deferral data.
- `coopDefaultExposure` (`coop-system.ts:460-514`) does expose `callIds`, `unpaidCents`, `defaultEligibleCents`, `deferrals`, `debtCents`, but is only attached to `get_upcoming_obligations` and only when `unpaidCents > 0 || debtCents > 0` (`finance.ts:1233-1249`).

**Impact:** prior finding COOP-04 remains open. The agent cannot tell from the primary co-op observation whether it is on deferral 1 or 3, nor when the next due date is without calling a second tool.

**Exact fix:**
1. Add a derived helper `coopOutstandingCallView(state)` in `src/farmbench/engine/coop-system.ts` returning, for each scheduled `coop_capital_call`: `{ id, amountCents, dueYearIndex, dueDay, deferrals, deferralCap }` using `coopDefaultExposure` + `coopCallDeferrals`.
2. Include it as `outstandingCall` (or `outstandingCalls`) in the `buildObservation` coop block (`observe.ts:6346`) and in `get_coop_status` (`registry/observe.ts:1660-1674`).

**Positive regression scenario:** call deferred twice via `coop_capital_call { defer: true }`; `buildObservation(state).coop.outstandingCall` reports `deferrals: 2`, `deferralCap: 3`, and the shifted `dueDay`.

**Negative regression scenario:** member with no scheduled call and no default must omit the field (or return an empty list) without changing the existing observation fields or hashes for a non-member run.

---

## COOP-04 — Medium

**Title:** An early scheduled call that is paid before day 30 lets the engine re-issue the same `COOPCALL-ENGINE-<year>` id and charge a second call.

**Evidence (source-verified):**
- `schedule_coop_capital_call` (`finance.ts:2518-2620`) appends a scheduled item but never writes the `coop_call_scheduled:<year>` guard (`COOP_CALL_SCHEDULED_PREFIX`, `coop-system.ts:84`).
- `coop_capital_call` pays any call with `(dueYearIndex ?? yearIndex) <= yearIndex` (`finance.ts:2381-2384`), so a call scheduled on day 1 (due day 15) can be paid on day 2; the item is then removed.
- `scheduleEngineCoopCapitalCall` (`coop-system.ts:125-155`) re-checks only `applications.includes(key)` and `scheduled.some(id === id)`; both are false after the payment, so it creates `COOPCALL-ENGINE-0` again on day 30 for the same crop year (`amountCents` now includes the earlier paid equity).

**Impact:** repeatability and id-uniqueness break: two calls in one crop year with the same id; the member is charged twice.

**Exact fix:**
1. In `schedule_coop_capital_call` (`finance.ts:2610-2620`), append `${COOP_CALL_SCHEDULED_PREFIX}${dueYearIndex}` to `programsState.applications` when returning the new scheduled call (preserve existing funds). This makes the engine producer skip that year after a tool-issued call, whether it is still outstanding or already paid.
2. Optionally reject scheduling before `COOP_CAPITAL_CALL_ISSUE_DAY` (`clock.day < COOP_CAPITAL_CALL_ISSUE_DAY`) to make the day-30 issue date authoritative.

**Positive regression scenario:** day 1 `schedule_coop_capital_call` → `OK`; day 2 `coop_capital_call` → `OK`; after the day-30 Night `scheduleEngineCoopCapitalCall`, expect exactly zero scheduled `coop_capital_call` items and no new `COOPCALL-ENGINE-0`.

**Negative regression scenario:** with no prior tool call, the day-30 engine pass still issues exactly one `COOPCALL-ENGINE-0`; a second `schedule_coop_capital_call` in the same year still returns `CALL_ALREADY_SCHEDULED`.

---

## COOP-05 — Low

**Title:** Membership-active gate is missing on member-initiated call tools and on departure.

**Evidence (source-verified):**
- `coopMembershipActive` (`coop-system.ts:517-534`) is enforced by `settleDueCoopCapitalCalls` (`coop-system.ts:551-553`) and `writeDownCoopFailure` clears scheduled calls, but `coop_capital_call` (finance.ts:2376), `schedule_coop_capital_call` (finance.ts:2560) and `leave_coop` (finance.ts:2686) check only `coop === undefined`.
- `leave_coop` does not filter `coop_capital_call` items from `state.scheduled`; a departed member (`membershipShares: 0`) can still pay a leftover call and add equity back (`finance.ts:2478-2487`).

**Impact:** the tool path and the Night path disagree on who may hold/settle a call; post-departure state can re-acquire equity on a zero-share record.

**Exact fix:**
1. In `leave_coop`, filter `kind !== COOP_CAPITAL_CALL_KIND` from `scheduled`.
2. In `coop_capital_call` and `schedule_coop_capital_call`, gate on `coopMembershipActive(state)` and return `VALIDATION_ERROR` (with `enablingTool: 'join_coop'`).

**Positive regression scenario:** `leave_coop` on a member with an outstanding call leaves no scheduled `coop_capital_call`; a subsequent `coop_capital_call` returns a validation error and posts nothing.

**Negative regression scenario:** an active member's call behaves as today (pay succeeds, defer succeeds).

---

## COOP-06 — Low

**Title:** `coopDefaultExposure.debtCents` advertises the full payable while `pay_coop_call` only requires the written-down recoverable balance.

**Evidence (source-verified):**
- `coopDefaultExposure.debtCents` sums restorable `coop_call_default_cents` plus the `coop_call_payable_cents` remainder (`coop-system.ts:481-509`).
- `pay_coop_call` requires cash only for `outstandingCoopCallDebtCents` (the write-down amount) (`finance.ts:2763-2779`) and then calls `settleDefaultedCoopCallPayables` (`coop-system.ts:363-420`), which clears the payable leg without cash.

**Impact:** conflicting required-payment figures between `get_upcoming_obligations` and the recovery tool's `INSUFFICIENT_FUNDS` shortfall.

**Exact fix:** either (a) label both values separately in `coopDefaultExposure` (`recoverableCents` vs `payableCents`, keeping `debtCents` for the sum) and publish the payable wall item amount as the restorable balance, or (b) require cash for both legs in `pay_coop_call`. Prefer (a) to avoid double-counting the same loss.

**Positive regression scenario:** after a default, `get_upcoming_obligations` reports `recoverableCents` equal to the amount `pay_coop_call` demands and `payableCents` separately.

**Negative regression scenario:** no default on record → no exposure block and `pay_coop_call` returns `NO_DEFAULT`.

---

## Summary

| Id | Severity | Stage | One-line |
|---|---|---|---|
| COOP-01 | Critical | 5 | Night loop never reaches the default write-down; calls defer forever |
| COOP-02 | High | 3/5 | Observation names `pay_coop_call` for a non-defaulted call |
| COOP-03 | Medium | 1–3 | Deferral count and outstanding-call view not disclosed |
| COOP-04 | Medium | 1–2 | Early-paid call is re-issued with the same id |
| COOP-05 | Low | 1 | Departed/failed membership not gated on call tools |
| COOP-06 | Low | 5 | Exposure `debtCents` vs payable demand mismatch |


---

## Implementation status (2026-01-01)

Verified against the current tree after the parallel entity-readiness fixes landed. Regression coverage lives in `tests/unit/entity-readiness/coop-capital-call.test.ts` (one or more tests per finding id).

| Id | Severity | Status | Files / symbols | Evidence |
|---|---|---|---|---|
| COOP-01 | Critical | Implemented and verified | `src/farmbench/engine/coop-system.ts` (`settleDueCoopCapitalCalls` defaults at `deferrals >= COOP_CALL_DEFERRAL_CAP`; `settleOverdueCoopCalls` uses `>=` and the shifted-due-date ordinal) — fix was already in the shared tree | `coop-capital-call.test.ts` COOP-01 (positive: default on the 4th due Night via `settlementSweepsNight`, one `COOP_CALL_DEFAULT`, 5% write-down, debt key, −10 standing, call removed; negative: solvent member pays, no default, standing unchanged); `tests/coop-call.test.ts` 6 pass |
| COOP-02 | High | Implemented and verified | `src/farmbench/engine/observe.ts` (`preferredTool`/`prerequisite`: `defaulted → pay_coop_call`, `dueCall → coop_capital_call`, else `deliver_to_coop`) — fix already in the shared tree | `coop-capital-call.test.ts` COOP-02 (outstanding call → `coop_capital_call`; defaulted → `pay_coop_call`; none → `deliver_to_coop`) |
| COOP-03 | Medium | Implemented and verified | `src/farmbench/engine/coop-status.ts` (`coopOutstandingCallView`, `CoopStatusView.outstandingCall`), `src/farmbench/engine/observe.ts` coop block, `src/farmbench/tools/registry/observe.ts` `get_coop_status` — fix already in the shared tree | `coop-capital-call.test.ts` COOP-03 (defer twice → `deferrals: 2`, `deferralCap: 3`, shifted `dueDay: 58` in both observation and tool; no call → field omitted) |
| COOP-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance.ts` `schedule_coop_capital_call` (writes `${COOP_CALL_SCHEDULED_PREFIX}${dueYearIndex}`, refuses scheduling before `COOP_CAPITAL_CALL_ISSUE_DAY`) — fix already in the shared tree | `coop-capital-call.test.ts` COOP-04 (schedule day 30 → pay → engine pass schedules nothing; engine still issues one call when unscheduled) |
| COOP-05 | Low | Implemented and verified | `src/farmbench/tools/registry/finance.ts` (`leave_coop` filters `COOP_CAPITAL_CALL_KIND`; `coop_capital_call` / `schedule_coop_capital_call` / `pay_coop_call` gate on `coopMembershipActive`) — fix already in the shared tree | `coop-capital-call.test.ts` COOP-05 (leave cancels the call; `coop_capital_call` returns non-OK with `enablingTool: 'join_coop'`) |
| COOP-06 | Low | Implemented and verified | `src/farmbench/engine/coop-system.ts` (`CoopDefaultExposure.recoverableCents`, `.payableCents`; `debtCents` kept as the sum), `src/farmbench/engine/finance/obligations-night.ts` (coop-call wall item publishes the recoverable balance with `enablingTool: 'pay_coop_call'`), `tests/unit/runner/finance-obligations-tools.test.ts` updated to the new contract | `coop-capital-call.test.ts` COOP-06 (wall item and `coopDefaultExposure.recoverableCents` equal the cash `pay_coop_call` demands, `payableCents` reported separately; paying with cash equal to the recoverable balance succeeds) |

### Intentional behaviour changes

- `coopDefaultExposure` now publishes `recoverableCents` (what `pay_coop_call` demands in cash) and `payableCents` (the booked accounts-payable remainder) alongside the unchanged `debtCents` sum.
- `get_upcoming_obligations` no longer repeats the accounts-payable remainder under the defaulted call id; the `coop-call-payable-<id>` wall item carries the recoverable balance and names `pay_coop_call`, while the ledger payable remains on the wall as the `accounts-payable` item.
