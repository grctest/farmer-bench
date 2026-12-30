# Stage 5 — Capital calls

*Does `settleDueCoopCapitalCalls` remove real cash on the due date?*

## Design intent

- `lat.md/community-welfare.md:37`: calls are 10% of equity
  (`COOP_CAPITAL_CALL_PCT`), issued on day 30 with a 14-day notice window.
- `lat.md/finance.md:25`: the Night lending pass calls
  `settleDueCoopCapitalCalls` immediately before `settleOverdueCoopCalls`,
  `scheduleEngineCoopFailure` and `writeDownCoopFailure`.
- `lat.md/finance.md:31`: `coop_capital_call` debits `coop_equity` and credits
  `cash`, so a paid call does not leak value.

## Source-verified

- Terms: `src/farmbench/engine/coop-system.ts#coopCapitalCallTerms` (line 102)
  derives `COOP_CAPITAL_CALL_PCT` (0.1) and `COOP_CAPITAL_CALL_NOTICE_DAYS` (14)
  from state; callers cannot set size or date.
- Engine producer: `src/farmbench/engine/coop-system.ts#scheduleEngineCoopCapitalCall`
  (line 125) issues `COOPCALL-ENGINE-<year>` once per year when day ≥ 30 and
  equity > 0.
- Settlement: `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls`
  (line 536) matches the due item, gates on `coopMembershipActive`, and posts
  `coop_equity` debit / `cash` credit.
- Default path: `src/farmbench/engine/coop-system.ts#settleOverdueCoopCalls`
  (line 423) → `applyCoopCallDefault` (line 212) after the deferral cap; this
  can escalate to `scheduleEngineCoopFailure` (line 159) on day 365.
- Night caller chain: `src/farmbench/engine/finance/lending-night.ts` lines
  162–166 (`settlementSweepsNight`), invoked from
  `src/farmbench/engine/finance-system.ts` → `settlementSweepsNight`.
- Agent tools: `src/farmbench/tools/registry/finance.ts#schedule_coop_capital_call`
  (line 2518), `#coop_capital_call` (line 2354), `#pay_coop_call` (line 2757).
- Upcoming obligations: `PAYABLE_SCHEDULED_KINDS` in
  `src/farmbench/engine/finance/obligations-night.ts` (line 52) includes
  `coop_capital_call`.

## Runtime-probed (`--seed 1`)

`run/probe-coop-season.output.txt`:

- Day-30 Night: scheduled `{ id: "COOPCALL-ENGINE-0", dueDay: 44,
  dueYearIndex: 0, amountCents: 10000 }`.
- Day-44 Night: posting
  `Co-op capital call COOPCALL-ENGINE-0`: **debit `coop_equity` 10,000, credit
  `cash` 10,000**. Persisted equity 100,000 → 110,000; NAV `coopEquity` 85,000 →
  93,500; `COOP_CAPITAL_CALL` notice filed; scheduled item removed.

`run/probe-coop-call-tools.output.txt` (agent tool path):

- `schedule_coop_capital_call` ignored caller `callPct:0.5` and `dueDay:2`
  (reported in `ignoredArgs`), derived `callCents:10000`, `callPct:0.1`,
  `dueDay:15` (day 1 + 14).
- A second schedule returned `CALL_ALREADY_SCHEDULED`.
- `coop_capital_call { defer: true }` shifted the due day 15 → 22, recorded
  `deferrals: 1`, and moved no cash.
- `coop_capital_call` (no defer) paid it: **cash −10,000, equity +10,000**.

## What works

- The engine issues the call on day 30 and settles it on the due date with real
  cash leaving the ledger.
- Caller-supplied `callPct` and due dates are rejected/ignored and the
  engine-derived terms are used.
- Deferrals are persisted and bounded (cap 3).
- The default path and failure escalation exist and are wired in the same Night
  sweep.

## What is broken or missing for an agent

1. **`coop_capital_call` and `schedule_coop_capital_call` do not gate on
   `coopMembershipActive`.** They only check `coop !== undefined`. After a
   failure or departure a member can schedule a call that
   `settleDueCoopCapitalCalls` will then refuse to settle (it returns early on
   `!coopMembershipActive`), leaving a permanently unsettled scheduled item.
   *Fix:* use `if (!coopMembershipActive(state))` in both handlers and return
   `PRECONDITION_FAILED` with `enablingTool: join_coop`.

2. No functional defect on the due-date cash removal itself.

## Fix summary

| Severity | Location | Fix |
|---|---|---|
| P1 (shared with F1) | `src/farmbench/tools/registry/finance.ts#coop_capital_call`, `#schedule_coop_capital_call` | Gate on `coopMembershipActive(state)` instead of `coop !== undefined` |
