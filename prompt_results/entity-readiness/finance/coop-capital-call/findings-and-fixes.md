# Findings and fixes — co-op capital call and default

Counts: **0 Critical, 2 High, 3 Medium, 1 Low.**
Evidence setup: seed 42, current ruleset, `standard diversified farm`, 365 days. Runtime not re-probed.

---

## COOP-01 — Member tool and engine can create two calls in one year (High, source-verified)

**Where:** `src/farmbench/engine/coop-system.ts#scheduleEngineCoopCapitalCall` (`coop-system.ts:114-140`); `src/farmbench/tools/registry/finance.ts#schedule_coop_capital_call` (`finance.ts:2091-2121`).

**What:** the engine guards on `applications.includes('coop_call_scheduled:<year>')`; the member tool guards on an existing `scheduled` item for the due year. A member call on day 30 creates `COOPCALL-<year>`; the Night engine then sees no applications key and creates `COOPCALL-ENGINE-<year>`, both due day 44.

**Why it matters:** two obligations in one year, double cash exposure, and the setup for the same-day settlement corruption in COOP-02. The "one call per year" authority is not singular.

**Exact fix:** make `scheduleEngineCoopCapitalCall` also check for any scheduled `COOP_CAPITAL_CALL_KIND` item for the year, and make `schedule_coop_capital_call` check the engine applications key; better, keep one call id per year (`COOPCALL-ENGINE-<year>`) and turn the member tool into a payment-only tool.

**Regression scenarios:**
- Positive: no call scheduled → day-30 engine creates exactly one call.
- Negative: member schedules on day 30 → engine skips; total outstanding calls for the year is one.

---

## COOP-02 — Same-day settlement of two calls loses one equity increment (High, source-verified)

**Where:** `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` (`coop-system.ts:353-356`, `:440-447`).

**What:** `const coop = state.extendedSystems?.coop` is captured before the loop; each paid item writes `coop: { ...coop, equityCents: coop.equityCents + callCents, ... }`. With two due calls the second write starts from the original equity, so persisted equity rises by only the second amount while the ledger receives both `coop_equity` debits.

**Why it matters:** state corruption: ledger `coop_equity` and persisted `equityCents` diverge, violating the invariant hub's exact-match rule and understating NAV.

**Exact fix:** inside the loop read the current co-op from `next.extendedSystems?.coop` (or accumulate `paidCents` and apply once after the loop), not the pre-loop `coop`.

**Regression scenarios:**
- Positive: one due call → equity increases by the call and ledger matches.
- Negative: two due calls same day → equity increases by the sum and ledger `coop_equity` equals persisted equity (invariant passes).

---

## COOP-03 — Default fires before the rescheduled due date (Medium, source-verified)

**Where:** `src/farmbench/engine/coop-system.ts:360-411`; `:283-299`.

**What:** after the third deferral the item is rescheduled +7 days and the count becomes 4; `settleOverdueCoopCalls` then defaults any count `> 3` immediately in the same Night. The `DEFERRAL_CAP_REACHED` notice advertises a "next due" date that is never reached.

**Why it matters:** the member loses a week of notice, and the notice is misleading.

**Exact fix:** do not increment to 4 on the cap night; keep the count at 3 and reschedule, and let `settleOverdueCoopCalls` default only when the item's due date has passed with `deferrals >= cap` (or default immediately but emit a notice without a "next due" promise).

**Regression scenarios:**
- Positive: third shortfall → count stays 3, due date +7, no default yet.
- Negative: at the rescheduled due date with no cash → default once.

---

## COOP-04 — Default debt marker is outside the ledger and NAV and unpayable (Medium, source-verified)

**Where:** `src/farmbench/engine/coop-system.ts#coopCallDebtKey` (`coop-system.ts:185-187`), written at `:233-238`; only readers are `coopDefaultExposure` (`:311-336`) and `get_upcoming_obligations` (`registry/finance.ts:988-1004`).

**What:** a default adds `coop_call_default_cents:<year>` to `programsState.funds`, but no liability is posted and no scoring or repayment path consumes it. NAV does not reflect the obligation.

**Why it matters:** the farm appears more valuable than it is after a default; the "recoverable debt" can never be recovered.

**Exact fix:** post a liability (or add a NAV liability bucket) for the defaulted amount and add a repayment action that clears the debt key, or remove the debt marker and treat the write-down as final.

**Regression scenarios:**
- Positive: default → NAV liability (or ledger payable) increases by the defaulted amount, and a repayment clears it once.
- Negative: no default → no debt key and no NAV liability.

---

## COOP-05 — Member tool settles any outstanding call regardless of due day (Medium, source-verified)

**Where:** `src/farmbench/tools/registry/finance.ts:1960-1966`; scheduling `:2034-2132`.

**What:** `coop_capital_call` selects the first call with `dueYearIndex <= current year`, ignoring `dueDay`. A member can schedule a call and settle it the same day, bypassing the day-30 issue/day-44 due cadence. The obligation is partly member-authored.

**Why it matters:** the engine-issued schedule is not authoritative; a member can create and pay calls at will, and can also prepay before the due date without an explicit prepayment contract.

**Exact fix:** require `dueDay <= clock.day` (and matching year) before settling, and remove the member scheduling path or restrict it to a voluntary equity contribution tool with its own name.

**Regression scenarios:**
- Positive: engine call due day 44, member pays on day 44 → `OK`.
- Negative: member schedules and pays on day 30 → refused `CALL_NOT_DUE` (or routed to a voluntary contribution), no scheduled call created.

---

## COOP-06 — Stale caveats about deferral action/observation (Low, source-verified)

**Where:** prompt notes COOP-03/COOP-04; current `coop-system.ts:311-336`, `registry/finance.ts:988-1004`.

**What:** "no deferral action" is by design (deferral is automatic on insufficient cash), and the deferral count is exposed through `coopDefaultExposure` in `get_upcoming_obligations`.

**Why it matters:** stale notes mislead later reviews.

**Exact fix:** update the implementation notes; no source change.

**Regression scenarios:**
- Positive: outstanding call → `get_upcoming_obligations` includes `coopDefaultExposure.deferrals`.
- Negative: no call and no debt → field omitted.
