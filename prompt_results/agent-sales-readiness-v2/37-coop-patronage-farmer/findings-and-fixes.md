# 37 - Findings and fixes

Severity rubric: Critical = core-loop blocker / state corruption / harness crash /
money mint. High = advertised capability dead, materially misleading,
economically exploitable or major compliance gap. Medium = partial mechanic,
hidden state or material agent friction. Low = localized schema/doc/helper drift.

No Critical or High findings were source-verified for this lens.

---

## F37-01 - Year-end patronageNight can never pay (Medium)

Re-verified: `transfers-night.ts:54-71` (eligible = delivered - patronized), `community.ts:798-801` (only delivery writer increments both), `invariants.ts:257-269` (source-verified). Line range drifted from `:64-71` to `:54-71`; substance unchanged.

- Evidence class: **source-verified**
- Symbols:
  - `src/farmbench/engine/finance/transfers-night.ts:64-71` (`patronageNight` computes `eligibleBushels = deliveredBushels - patronizedBushels`)
  - `src/farmbench/tools/registry/community.ts:798-801` (`deliver_to_coop` increments both `deliveredBushels` and `patronizedBushels` by the same `conformingBushels`)
  - `src/farmbench/engine/state/invariants.ts:257-269` (invariant requires `patronized <= delivered`)
- Why it matters: `deliver_to_coop` is the only writer of `deliveredBushels` (grep across `src/farmbench`). Because it also writes `patronizedBushels`, `eligibleBushels` is always 0 at day 365, so the cash/equity split branch in `patronageNight` never executes for a fresh run. The documented year-end distribution (`lat.md/community-welfare.md#Cooperatives`: "Patronage is capped once per year by `lastPatronageYearIndex`") is dead; patronage is only paid at delivery. `patronageNight` still advances `lastPatronageYearIndex` and the invariant therefore "passes".
- Exact fix: stop incrementing `patronizedBushels` in the delivery handler and let the Night distribution consume the residual, or keep delivery payment and delete/relabel the `patronageNight` distribution branch plus its doc claim. If both are intended, track delivery-paid bushels in a separate field (e.g. `paidAtDeliveryBushels`) so Night distributes only the remainder.
- Regression scenarios:
  - Positive: deliver a conforming lot, do not pay patronage at delivery, advance to day 365, assert one `COOP_PATRONAGE` notice and a 50/50 ledger split.
  - Negative: deliver the same lot twice across two days; assert total patronage never exceeds `deliveredBushels × 5c`.

---

## F37-02 - Retained margin is documented but has no live caller (Medium)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/coop.ts:106-117` (`retainedMarginCents`); the only non-test callers are read-side: the observation block `src/farmbench/engine/observe.ts:3418-3421` (computed on `deliveredBushels`) and the public barrel `src/farmbench/public/engine.ts:765`. No settlement path calls it.
- Corrected (enhancement pass): the original claimed the public barrel was the *only* non-test reference; `observe.ts:3418` now also calls it for display. The defect is unchanged - neither `deliver_to_coop` (`community.ts:726-767`) nor `patronageNight` (`transfers-night.ts:71-141`) deducts the margin - so it remains Medium, but the "no caller at all" scope was incomplete.
- Why it matters: the doc comment and the co-op domain describe margin retained per bushel/ton to fund the co-op, but `deliver_to_coop` and the Night path never deduct it. An agent budgeting from the docs overstates net patronage; the observation even publishes the un-deducted number, reinforcing the wrong budget.
- Exact fix: apply `retainedMarginCents(conformingBushels, ...)` inside the delivery settlement (or the Night split), posting the retained part to a co-op equity/retained account; otherwise remove the helper and the documentation claim.
- Regression scenarios:
  - Positive: a delivery of N bushels posts exactly `patronage - retainedMargin` to cash+equity and `retainedMargin` to the retained account.
  - Negative: a zero-bushel delivery posts no retained margin and no patronage.

---

## F37-03 - Allocated (illiquid) equity is booked as current income (Medium)

Re-verified: `community.ts:749-766` and `transfers-night.ts:119-138` both credit the equity leg to `coop_patronage`; `transfers-night.ts:35-51` includes that account in taxable income (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols:
  - `src/farmbench/tools/registry/community.ts:749-766` (equity half credited to `coop_patronage`)
  - `src/farmbench/engine/finance/transfers-night.ts:119-138` (same at Night)
  - `src/farmbench/engine/finance/transfers-night.ts:35-51` (`taxableIncomeIncludingPatronageCents` includes `coop_patronage`)
  - `src/farmbench/engine/coop.ts:68-71` ("the cash part is taxable when received and the equity part is retired years later")
- Why it matters: both halves hit one income account, so the tax audit measures the equity half as income even though it is illiquid and only realizable years later. The persona asks to verify "the cash half is taxable when received and the equity half is haircut in scoring"; the haircut is real (F37 stage 3), but the tax treatment does not distinguish the halves.
- Exact fix: credit the allocated-equity leg to an equity/non-income account (e.g. `coop_equity` contra-allocation) and book income only on cash or on equity redemption; or explicitly document that all patronage is taxable on allocation.
- Regression scenarios:
  - Positive: a 50/50 distribution leaves taxable income increased by only the cash half.
  - Negative: a 100% cash distribution still increases taxable income by the full amount.

---

## F37-04 - Multiple same-night capital calls overwrite each other's equity (Low)

Re-verified: `coop-system.ts:353` captures `coop` once; `:440-447` writes `equityCents: coop.equityCents + callCents` per iteration (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/coop-system.ts:353-359` captures `coop` once; `:440-447` writes `equityCents: coop.equityCents + callCents` on each loop iteration.
- Why it matters: if two call items are due the same night, the second write starts from the stale snapshot and loses the first call's equity increment (the ledger still has both debits), tripping the `coop_equity` invariant or understating NAV.
- Exact fix: re-read `next.extendedSystems?.coop` at the top of each iteration.
- Regression scenarios:
  - Positive: two due calls in one Night produce equity equal to the sum of both and the ledger invariant holds.
  - Negative: re-running the same Night is idempotent (no double debit).

---

## F37-05 - Deferral-cap off-by-one (Low)

Re-verified: `coop-system.ts:291` uses `>` and `:364` uses `>=` against `COOP_CALL_DEFERRAL_CAP = 3` (`coop.ts:41`); `coop-system.ts:325` repeats the `>` predicate (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/coop-system.ts:291` (`coopCallDeferrals > COOP_CALL_DEFERRAL_CAP`) vs `:364` (`capReached = deferrals >= COOP_CALL_DEFERRAL_CAP`).
- Why it matters: the cap notice says the cap is reached at 3 deferrals, but defaulting requires a 4th (`> 3`). The agent is told it is at the cap while the call is still merely deferred, delaying the recoverable-debt path by a week.
- Exact fix: use one predicate (`>=`) in both places, or state the cap as "4 deferrals".
- Regression scenarios:
  - Positive: after the published cap the next unpaid due date defaults the call.
  - Negative: before the cap no default marker is written.

---

## F37-06 - Member can self-declare co-op failure (Low)

Re-verified: `finance.ts:2136-2170` appends `coop_failure:<year>` with only a membership check; `coop-system.ts:471-477` and `:513-552` consume it (source-verified). Unchanged.

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/finance.ts:2136-2170` (`record_coop_failure` just appends `coop_failure:<year>`); `src/farmbench/engine/coop-system.ts:472-477` and `:513-552` consume it.
- Why it matters: a member can wipe its own equity and membership shares without any co-op-side condition, then use the failure path's standing penalty on itself. It is self-harm rather than an exploit, but it is not a world-driven event as the docs imply.
- Exact fix: gate `record_coop_failure` behind an engine condition (insolvency/default marker) or rename it to a voluntary liquidation with member-confirmed semantics.
- Regression scenarios:
  - Positive: a defaulted call escalates to failure at year end.
  - Negative: a member with no default cannot record a failure.

---

## F37-07 - Patronage due is not exposed by the co-op read tools (Low)

- Corrected (enhancement pass, partial): the settlement year IS now observable. `get_coop_status` (`src/farmbench/tools/registry/observe.ts:1540-1563`, `lastPatronageYearIndex` at `:1562`) and the `coopPatronage` sales slice (`src/farmbench/engine/observe-views.ts:1302-1307`) expose it, so the original claim "cannot see whether the year already settled" no longer holds. What is still missing is the pending side: `eligibleBushels`/`patronageDueCents`/`deliveredBushels`/`patronizedBushels` are exposed by no read tool (`finance.ts:1809-1849`, `observe.ts:3402-3423`, `observe-views.ts:1302-1307`). Severity stays Low.
- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/finance.ts:1809-1849` (`get_coop_equity` returns value/equity/haircut/shares/departure only); `src/farmbench/engine/observe.ts:3401-3423` exposes equity, standing and retained margin but not `delivered - patronized` or `lastPatronageYearIndex`.
- Why it matters: the agent cannot see how much patronage is pending or whether the year already settled without inferring from notices, which is material friction for planning the day-365 event.
- Exact fix: add `patronageDueCents`, `eligibleBushels`, `deliveredBushels`, `patronizedBushels` and `lastPatronageYearIndex` to the `get_coop_equity` payload.
- Regression scenarios:
  - Positive: after a delivery the read shows a non-zero patronage due.
  - Negative: after settlement the read shows zero due and the current year index.

---

## New findings (enhancement pass)

## NEW-01 - Defaulted co-op call debt is stranded across a year boundary (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/coop-system.ts:185-187` (`coopCallDebtKey(yearIndex)`), `:233-238` (debt booked under the current year key on default), `src/farmbench/tools/registry/finance.ts:2262-2268` (`pay_coop_call` reads only `coopCallDebtKey(state.clock.yearIndex)`), `:2298-2301` (pays and zeroes that key only).
- Why it matters: the recoverable-debt marker is year-scoped but the funds map persists across years. A call that defaults late in a crop year (the failure escalation is at day 365, `coop-system.ts:148-168`) can no longer be paid in the next year: `pay_coop_call` returns `NO_DEFAULT` while the old debt remains in `programsState.funds`, and `coopDefaultExposure` (`coop-system.ts:311-337`) also reads only the current year. The advertised "recoverable" path is silently lost at the year boundary.
- Exact fix: make the debt key stable across years (e.g. `coop_call_default_cents:<callId>`) or have `pay_coop_call`/`coopDefaultExposure` scan all `coop_call_default_cents:` keys and pay the oldest first, reporting which year was settled.
- Regression scenarios:
  - Positive: default a call on day 360, roll to the next year, `pay_coop_call` still finds and settles the debt and restores equity.
  - Negative: paying the debt zeroes the marker so a second `pay_coop_call` returns `NO_DEFAULT` (no double payment).

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F37-01 | Confirmed (line drift `:64-71` -> `:54-71`) |
| F37-02 | Corrected (scope: read-side caller in `observe.ts:3418`; still no settlement caller) |
| F37-03 | Confirmed |
| F37-04 | Confirmed |
| F37-05 | Confirmed |
| F37-06 | Confirmed |
| F37-07 | Corrected (partial: `lastPatronageYearIndex` now exposed by `get_coop_status`; pending bushels still hidden) |
| NEW-01 | New (Low, cross-year defaulted-call debt) |

Counts: 5 confirmed, 2 corrected, 0 invalidated, 1 new. No runtime probe was run; all dispositions are source-verified against the current tree.
