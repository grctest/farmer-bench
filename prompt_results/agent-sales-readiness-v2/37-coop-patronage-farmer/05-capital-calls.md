# Stage 5 - Capital calls: does `settleDueCoopCapitalCalls` remove real cash on the due date?

**Question:** does `settleDueCoopCapitalCalls` remove real cash on the due date?

**Stage verdict: PASS WITH FINDINGS.** A due call really debits cash and credits co-op equity, and
the ledger and `finance.cashCents` stay reconciled. But the documented "one authoritative call per
crop year" is not enforced: the same year's call id can be scheduled and paid repeatedly.

## Authorities

- **Doc:** `lat.md/community-welfare.md#Cooperatives` - "calls are 10% of equity per
  `COOP_CAPITAL_CALL_PCT`, issued on day 30 with a 14-day notice window".
- **Doc:** `lat.md/finance.md#Credit and debt` - "A co-op capital call has one authoritative id per
  crop year (`COOPCALL-ENGINE-<year>`), shared by the engine producer and
  `schedule_coop_capital_call`, so a second call for the year is refused."
- **Doc:** `lat.md/finance-night.md#Lending and covenants` - `settlementSweepsNight` runs the co-op
  helpers in order.

## Live-caller chain (source-verified)

- `src/farmbench/engine/finance/lending-night.ts:115-119` in `settlementSweepsNight`:
  `scheduleEngineCoopCapitalCall -> settleDueCoopCapitalCalls -> settleOverdueCoopCalls ->
  scheduleEngineCoopFailure -> writeDownCoopFailure`.
- `src/farmbench/engine/coop-system.ts:119` `scheduleEngineCoopCapitalCall`: on day 30 with
  `equity > 0`, guarded by application key `coop_call_scheduled:<year>` and scheduled id
  `COOPCALL-ENGINE-<year>`; terms from `coopCapitalCallTerms` (`:96`, 10% of equity, due +14 days).
- `coop-system.ts:502` `settleDueCoopCapitalCalls`: matches due-day items, defers 7 days when cash
  is short (cap `COOP_CALL_DEFERRAL_CAP = 3`), otherwise posts `coop_equity` debit / `cash` credit
  and updates `finance.cashCents` from the ledger (`:578-624`).
- `coop-system.ts:417` `settleOverdueCoopCalls` -> `coop-system.ts:206` `applyCoopCallDefault`
  after the deferral cap.
- Tools: `coop_capital_call` (`finance.ts:2220`), `schedule_coop_capital_call` (`:2384`),
  `pay_coop_call` (`:2602`).

## Probe evidence (runtime-probed, `--seed 1`)

```
schedule_coop_capital_call {callPct:0.5, dueDay:1}
  -> OK {id:"COOPCALL-ENGINE-0", callCents:10000, callPct:0.1, dueDay:15,
         dueYearIndex:0, ignoredArgs:["callPct","dueDay"]}
coop_capital_call {}
  -> OK {callId:"COOPCALL-ENGINE-0", callCents:10000, deferrals:0, deferralCap:3}
cash 9,900,000 -> 9,890,000 ; equity 100,000 -> 110,000 ; NAV 22,496,000 -> 22,494,500
```

The NAV change is `-1,500`: the 10,000c of cash converted into equity is worth 8,500c at the 15%
haircut. That is the correct illiquidity cost, not a leak.

## Findings

### C1 [Medium] The "one call per crop year" rule is not enforced
`schedule_coop_capital_call` refuses only while a call for the year is still outstanding
(`coop-system.ts` `existing` check in the tool, `finance.ts:2441-2459`). Paying a call removes the
scheduled item and writes no year marker, so the tool can schedule the same `COOPCALL-ENGINE-<year>`
again, and the day-30 engine producer can schedule yet another after a tool-scheduled call was paid
early (it checks only `applications` and the scheduled id, `coop-system.ts:127-132`). Probe: three
schedule+pay cycles in one crop year all returned OK, moving equity `100,000 -> 110,000 -> 121,000 ->
133,100` and cash `9,900,000 -> 9,866,900`.
**Fix:** on settlement, write `coop_call_paid:<year>` (or keep a settled-call record), and have both
`scheduleEngineCoopCapitalCall` and `schedule_coop_capital_call` refuse when it exists. Add a
regression test for "pay then reschedule".

### C2 [Medium] A call still settles after the member has left or the co-op has failed
`settleDueCoopCapitalCalls` only checks `coop !== undefined` (`coop-system.ts:514-515`). `leave_coop`
and `writeDownCoopFailure` keep the co-op object (they zero shares/equity but do not clear scheduled
calls), so a later due call charges the ex-member and re-creates equity. Probe after a failure:
`schedule_coop_capital_call -> OK {callCents:25}`, `coop_capital_call -> OK`, equity `0 -> 275`.
**Fix:** cancel scheduled calls on departure/failure (or gate settlement on `membershipShares > 0`
and no `failedYearIndex`), and state in the departure result which obligations survive.

### C3 [Low] The engine call depends on being a member on day 30
`scheduleEngineCoopCapitalCall` runs only when `clock.day === 30` and equity is positive. A member
who joins later in the year never receives an engine call that year, and a member whose equity is
zero on day 30 (for example after a failure) never receives one again. The tool path still works,
so this is a cadence asymmetry rather than a blocker.
**Fix:** issue on the first Night at or after day 30 that has no call marker for the year, or
document the day-30-only rule in `lat.md/community-welfare.md`.

### C4 [Low] `coop_capital_call` pays any call regardless of due date
The tool accepts an outstanding call with `dueYearIndex <= current year` and ignores `dueDay`
(`finance.ts:2249-2255`), so a member can pre-pay. That is convenient and not a leak (cash becomes
equity at the haircut), but it is another path that bypasses the deferral clock.
**Fix:** document early payment explicitly, or require `dueDay <= clock.day` unless `prepay:true`.

## Verified working

- **runtime-probed** Real cash removal, real equity credit, reconciled ledger and cash, and a NAV
  move equal to the haircut.
- **runtime-probed** Caller `callPct`/`dueDay` do not size or date the call; they are echoed in
  `ignoredArgs`.
- **source-verified** `get_upcoming_obligations` lists the scheduled call before its due day
  (`obligations-night.ts:55,126-145`; asserted by `tests/unit/tools/wave-c-coop.test.ts:221-229`).
