# Verification — co-op capital call and default

## Fixed evidence setup
- Seed: `42`
- Ruleset: current ruleset
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**

## What was verified (source-verified)
- Published constants `COOP_CAPITAL_CALL_PCT = 0.1`, issue day 30, notice 14 days, deferral cap 3 (`coop.ts:32-41`).
- Engine schedule and guard (`coop-system.ts:114-140`); Night order (`lending-night.ts:128-130`).
- Terms/sizing (`coop-system.ts:91-106`).
- Due settlement, deferral reschedule, cap notice (`coop-system.ts:341-462`).
- Overdue default trigger (`coop-system.ts:283-299`) and default write-down/standing (`:195-275`).
- Member payment and scheduling handlers (`registry/finance.ts:1938-2027`, `2034-2133`).
- Debt key readers (`coopCallDebtKey` at `coop-system.ts:185`; `get_upcoming_obligations` at `registry/finance.ts:988-1004`).
- Invariant expectation for ledger co-op equity parity (`lat.md/community-welfare.md:37`).

## What could not be verified
- Runtime settlement of two same-day calls (no dispatcher probe); the stale-`coop` defect is established by source data flow.
- Whether the design intends the member scheduling tool at all (docs describe the call as engine-issued).
- Full 365-day season and year-boundary persistence of the debt marker.

## Queries used
- `grep` for `COOP_CAPITAL_CALL|COOP_CALL_DEFERRAL|scheduleEngineCoopCapitalCall|settleDueCoopCapitalCalls|settleOverdueCoopCalls|applyCoopCallDefault|coopCallDebtKey|coop_capital_call|schedule_coop_capital_call`.
- `grep` for `coopDefaultExposure` and `coop_call_default_cents`.
- Reads of `coop-system.ts`, `engine/coop.ts`, `registry/finance.ts`, `lending-night.ts`, `lat.md/community-welfare.md`.

## Evidence-class summary
- source-verified: all findings and stage conclusions.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt implementation notes; COOP-01/02 reproduced, COOP-03/04 clarified, COOP-06 stale.

## Enhancement pass

Re-derived every COOP finding from current source. Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days; **runtime not re-probed** (no bun test, harness, provider or lat CLI was run).

- COOP-01 confirmed: `coop-system.ts:114-140` guards only the applications key; `registry/finance.ts:2091-2107` guards only the scheduled item.
- COOP-02 confirmed: `coop-system.ts:353` captures `coop` before the loop; `:440-447` reuses it per item while `:413-429` posts both ledger debits.
- COOP-03 confirmed: cap night still increments to 4 and reschedules (`:364`, `:388-405`); `lending-night.ts:128-130` order lets `settleOverdueCoopCalls` default it the same Night.
- COOP-04 corrected: `pay_coop_call` (`registry/finance.ts:2244-2325`) repays the marker; the NAV omission remains.
- COOP-05 confirmed: `registry/finance.ts:1960-1966` ignores `dueDay`.
- COOP-06 confirmed: `registry/finance.ts:988-1004` publishes the deferral exposure.
- NEW-01 (Medium): the debt key is year-scoped (`coop-system.ts:185-187`, `:233-238`; read at `:316` and `registry/finance.ts:2262`), so a default not repaid before rollover is stranded.

Not settled from source: runtime settlement of two same-day calls (the stale-`coop` defect is a data-flow proof), whether the member scheduling tool is intended, and the full 365-day season. Queries used: `COOP_CAPITAL_CALL|COOP_CALL_DEFERRAL|scheduleEngineCoopCapitalCall|settleDueCoopCapitalCalls|settleOverdueCoopCalls|applyCoopCallDefault|coopCallDebtKey|coop_capital_call|schedule_coop_capital_call|pay_coop_call`; direct reads of `coop-system.ts`, `engine/coop.ts`, `registry/finance.ts`, `lending-night.ts`, `state/invariants.ts`.

Evidence-class summary for the enhancement pass: source-verified 7 dispositions (5 confirmed, 1 corrected, 1 new); committed-artifact 0; runtime-probed 0; historical 0.
