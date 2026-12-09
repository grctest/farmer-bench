# Findings and fixes — co-op capital call and default

Counts: **0 Critical, 2 High, 3 Medium, 1 Low.**
Evidence setup: seed 42, current ruleset, `standard diversified farm`, 365 days. Runtime not re-probed.
Enhancement pass: one Medium corrected (COOP-04) and one Medium added (NEW-01); original counts kept above.

---

## COOP-01 — Member tool and engine can create two calls in one year (High, source-verified)

**Where:** `src/farmbench/engine/coop-system.ts#scheduleEngineCoopCapitalCall` (`coop-system.ts:114-140`); `src/farmbench/tools/registry/finance.ts#schedule_coop_capital_call` (`finance.ts:2091-2121`).

**What:** the engine guards on `applications.includes('coop_call_scheduled:<year>')`; the member tool guards on an existing `scheduled` item for the due year. A member call on day 30 creates `COOPCALL-<year>`; the Night engine then sees no applications key and creates `COOPCALL-ENGINE-<year>`, both due day 44.

**Why it matters:** two obligations in one year, double cash exposure, and the setup for the same-day settlement corruption in COOP-02. The "one call per year" authority is not singular.

**Exact fix:** make `scheduleEngineCoopCapitalCall` also check for any scheduled `COOP_CAPITAL_CALL_KIND` item for the year, and make `schedule_coop_capital_call` check the engine applications key; better, keep one call id per year (`COOPCALL-ENGINE-<year>`) and turn the member tool into a payment-only tool.

**Regression scenarios:**
- Positive: no call scheduled → day-30 engine creates exactly one call.
- Negative: member schedules on day 30 → engine skips; total outstanding calls for the year is one.

Re-verified: `coop-system.ts:114-140` (engine guard on `coop_call_scheduled:<year>`) and `registry/finance.ts:2091-2107` (member guard on an existing scheduled item for the due year) (source-verified).

---

## COOP-02 — Same-day settlement of two calls loses one equity increment (High, source-verified)

**Where:** `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` (`coop-system.ts:353-356`, `:440-447`).

**What:** `const coop = state.extendedSystems?.coop` is captured before the loop; each paid item writes `coop: { ...coop, equityCents: coop.equityCents + callCents, ... }`. With two due calls the second write starts from the original equity, so persisted equity rises by only the second amount while the ledger receives both `coop_equity` debits.

**Why it matters:** state corruption: ledger `coop_equity` and persisted `equityCents` diverge, violating the invariant hub's exact-match rule and understating NAV.

**Exact fix:** inside the loop read the current co-op from `next.extendedSystems?.coop` (or accumulate `paidCents` and apply once after the loop), not the pre-loop `coop`.

**Regression scenarios:**
- Positive: one due call → equity increases by the call and ledger matches.
- Negative: two due calls same day → equity increases by the sum and ledger `coop_equity` equals persisted equity (invariant passes).

Re-verified: `coop-system.ts:353` captures `coop` before the loop; `:440-447` writes `{...coop, equityCents: coop.equityCents + callCents}` while the ledger at `:413-429` posts both debits (source-verified). The parity invariant is `state/invariants.ts:249-256`.

---

## COOP-03 — Default fires before the rescheduled due date (Medium, source-verified)

**Where:** `src/farmbench/engine/coop-system.ts:360-411`; `:283-299`.

**What:** after the third deferral the item is rescheduled +7 days and the count becomes 4; `settleOverdueCoopCalls` then defaults any count `> 3` immediately in the same Night. The `DEFERRAL_CAP_REACHED` notice advertises a "next due" date that is never reached.

**Why it matters:** the member loses a week of notice, and the notice is misleading.

**Exact fix:** do not increment to 4 on the cap night; keep the count at 3 and reschedule, and let `settleOverdueCoopCalls` default only when the item's due date has passed with `deferrals >= cap` (or default immediately but emit a notice without a "next due" promise).

**Regression scenarios:**
- Positive: third shortfall → count stays 3, due date +7, no default yet.
- Negative: at the rescheduled due date with no cash → default once.

Re-verified: `coop-system.ts:360-410` reschedules +7 and writes `deferrals + 1` even when `capReached` (`:364`, `:388-405`); `lending-night.ts:128-130` runs `settleDueCoopCapitalCalls` before `settleOverdueCoopCalls`; `coop-system.ts:287-292` defaults any item with deferrals `> 3` (source-verified). The "next due" in the cap notice (`:375`) is therefore never reached.

---

## COOP-04 (Medium -> Medium, corrected: the marker is repayable) — Default debt marker is outside the ledger and NAV

**Correction (enhancement pass):** the marker is not unpayable. `pay_coop_call` (`registry/finance.ts:2244-2325`) reads `coopCallDebtKey(current year)`, refuses with `NO_DEFAULT`/`INSUFFICIENT_FUNDS`, posts `coop_equity` debit / `cash` credit, zeroes the funds key and restores persisted equity (so the equity parity invariant still holds). The remaining true part is that no liability is booked and NAV does not reflect the default debt until it is paid; and the key is year-scoped (see NEW-01), so it is only repayable in the year of the default.

**Where:** `src/farmbench/engine/coop-system.ts#coopCallDebtKey` (`coop-system.ts:185-187`), written at `:233-238`; readers are `coopDefaultExposure` (`:311-336`), `get_upcoming_obligations` (`registry/finance.ts:988-1004`) and `pay_coop_call` (`registry/finance.ts:2262`).

**What:** a default adds `coop_call_default_cents:<year>` to `programsState.funds`, but no liability is posted and no scoring path consumes it. NAV does not reflect the obligation.

**Why it matters:** the farm appears more valuable than it is after a default; the "recoverable debt" can never be recovered.

**Exact fix:** post a liability (or add a NAV liability bucket) for the defaulted amount and add a repayment action that clears the debt key, or remove the debt marker and treat the write-down as final.

**Regression scenarios:**
- Positive: default → NAV liability (or ledger payable) increases by the defaulted amount, and a repayment clears it once.
- Negative: no default → no debt key and no NAV liability.

**Improved fix (enhancement pass):** `pay_coop_call` already clears the marker, so do not add a second repayment action. Instead post the defaulted amount to `accounts_payable` (or a NAV liability bucket) when the default is applied, have `pay_coop_call` discharge that payable, and make the marker non-year-scoped so a rollover cannot strand it (NEW-01).

---

## COOP-05 — Member tool settles any outstanding call regardless of due day (Medium, source-verified)

**Where:** `src/farmbench/tools/registry/finance.ts:1960-1966`; scheduling `:2034-2132`.

**What:** `coop_capital_call` selects the first call with `dueYearIndex <= current year`, ignoring `dueDay`. A member can schedule a call and settle it the same day, bypassing the day-30 issue/day-44 due cadence. The obligation is partly member-authored.

**Why it matters:** the engine-issued schedule is not authoritative; a member can create and pay calls at will, and can also prepay before the due date without an explicit prepayment contract.

**Exact fix:** require `dueDay <= clock.day` (and matching year) before settling, and remove the member scheduling path or restrict it to a voluntary equity contribution tool with its own name.

**Regression scenarios:**
- Positive: engine call due day 44, member pays on day 44 → `OK`.
- Negative: member schedules and pays on day 30 → refused `CALL_NOT_DUE` (or routed to a voluntary contribution), no scheduled call created.

Re-verified: `registry/finance.ts:1960-1966` selects the first call with `dueYearIndex <= current year`, with no `dueDay` test (source-verified).

---

## COOP-06 — Stale caveats about deferral action/observation (Low, source-verified)

**Where:** prompt notes COOP-03/COOP-04; current `coop-system.ts:311-336`, `registry/finance.ts:988-1004`.

**What:** "no deferral action" is by design (deferral is automatic on insufficient cash), and the deferral count is exposed through `coopDefaultExposure` in `get_upcoming_obligations`.

**Why it matters:** stale notes mislead later reviews.

**Exact fix:** update the implementation notes; no source change.

**Regression scenarios:**
- Positive: outstanding call → `get_upcoming_obligations` includes `coopDefaultExposure.deferrals`.
- Negative: no call and no debt → field omitted.

Re-verified: `registry/finance.ts:988-1004` publishes `coopDefaultExposure` when `unpaidCents > 0 || debtCents > 0`; `coop-system.ts:328-330` reports the max deferral count (source-verified).

---

## New findings (enhancement pass)

## NEW-01 (Medium, source-verified) — The default debt marker is year-scoped, so a defaulted call becomes unpayable after the year rolls over

- **Where:** `src/farmbench/engine/coop-system.ts#coopCallDebtKey` (`:185-187`), written at `:233-238` with `clock.yearIndex`; read with the current year in `coopDefaultExposure` (`:316`) and `pay_coop_call` (`registry/finance.ts:2262`).
- **What:** the debt is stored as `coop_call_default_cents:<year>`. `pay_coop_call` and the exposure readout only look up the current year's key. A default on day 365 (or any default not repaid before the year boundary) leaves the marker in `programsState.funds` forever, invisible to the status tool and impossible to repay, while its equity write-down has already been posted.
- **Why it matters:** the "recoverable debt" is silently forgiven after rollover and the farm's NAV never reflects it; the same persisted marker also makes the next year's exposure read zero, hiding the loss.
- **Exact fix:** either store the default debt under a non-year-scoped key (or a list of open default keys) and have `pay_coop_call` settle the oldest open marker, or add a year-boundary sweep that posts the outstanding marker to `accounts_payable` (a real liability) and clears it. Keep the once-only default guard keyed by call id.
- **Positive regression:** default in year 0, advance to year 1 → `coopDefaultExposure.debtCents` still reports the debt and `pay_coop_call` can clear it once.
- **Negative regression:** no default → no marker; a repaid marker → zero exposure and no second payment.

---

## Enhancement pass summary

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

| ID | Original severity | Disposition | Note |
|----|-------------------|-------------|------|
| COOP-01 | High | Confirmed | Engine and member guards still disjoint. |
| COOP-02 | High | Confirmed | Stale pre-loop `coop` still overwrites equity; ledger gets both debits. |
| COOP-03 | Medium | Confirmed | Cap night still reschedules and increments to 4, then defaults the same Night. |
| COOP-04 | Medium | Corrected | `pay_coop_call` exists and repays the marker; the NAV omission remains. Year-scope gap moved to NEW-01. |
| COOP-05 | Medium | Confirmed | Member tool still ignores `dueDay`. |
| COOP-06 | Low | Confirmed | Documentation-only caveat; deferral count is published. |
| NEW-01 | Medium | New | Year-scoped debt key strands a defaulted call after rollover. |

Counts: **5 confirmed / 1 corrected / 0 invalidated / 1 new**. Fix collisions: COOP-01's "one call id per year" fix would also close the duplicate-settlement path in COOP-02, but COOP-02 must still be fixed for two calls already persisted (e.g. member + engine in the same year) because a data migration cannot assume one item; COOP-04's liability fix and NEW-01's key fix touch the same funds seam and should be implemented together.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-COOP` - Co-op capital calls settle from live state, not a stale snapshot. Source: `engine/coop-system.ts`. Test: `tests/unit/engine/enh-coop-capital-calls.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
