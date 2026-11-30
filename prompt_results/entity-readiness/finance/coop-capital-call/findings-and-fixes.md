# Findings and fixes — Co-op capital call and default (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Day-30 engine issue, day-44 settlement, integer-cent sizing, unique id, once-only default guard and capped write-down are live. Economic result: No entity economics evidence; no runtime provider run.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** .

## Open findings

## COOP-01 [High] Shadow call posts cash immediately

`coop_capital_call` (`tools/registry/finance.ts:1551-1630`) derives terms from `coopCapitalCallTerms(state)` but posts `coop_equity`/`cash` and increments `equityCents` synchronously on whatever day the agent calls it. It has no day-30 guard, no 14-day notice, no deferred/default path and no `COOPCALL-ENGINE-<year>` id. The authoritative engine path is `coop-system.ts#scheduleEngineCoopCapitalCall:112-138`, called by `lending-night.ts:114` only on day 30. Two call definitions therefore exist, and the shadow one bypasses the published schedule.

- **Exact fix**: remove/rename `coop_capital_call` to a settled-call payment that requires an outstanding `COOP_CAPITAL_CALL_KIND` item, or make it delegate to the engine schedule with the day-30 guard and `COOPCALL-ENGINE-<year>` id.
- **Positive regression**: a pre-day-30 call returns `CALL_NOT_DUE`; after day 30 exactly one engine call settles with the 14-day notice.
- **Negative regression**: a repeated call id returns `DUPLICATE_CALL` with no cash/equity change.

## COOP-02 [High] Agent-authored second call in the same year

`schedule_coop_capital_call` (`tools/registry/finance.ts:1635-1735`) builds its own id `COOPCALL-<year>-<day>-<sequence>` (1699-1708) and schedules a `COOP_CAPITAL_CALL_KIND` item from `coopCapitalCallTerms(state)` at the *current* day. The engine already scheduled `COOPCALL-ENGINE-<year>` on day 30. Both are settled by the same `settleDueCoopCapitalCalls` (`coop-system.ts:277-379`), so an agent can stack two calls (and two write-downs on default) in one year, and can force an early due date. The tool also refuses to schedule when cash is insufficient (1690-1696), which is backwards for a payable.

- **Exact fix**: in `schedule_coop_capital_call`, reject if any `COOP_CAPITAL_CALL_KIND` item with `dueYearIndex === terms.dueYearIndex` exists (`CALL_ALREADY_SCHEDULED`), and drop the cash-at-scheduling precondition; keep `COOPCALL-ENGINE-<year>` as the single id authority.
- **Positive regression**: day 30 engine call exists; a second scheduling attempt returns the specific code with no new item.
- **Negative regression**: a genuine next-year call can still be scheduled after year rollover.

## COOP-03 [Medium] No agent deferral action; cap reached auto-defaults

`COOP_CALL_DEFERRAL_CAP = 3` (`engine/coop.ts:41`) is applied in `settleDueCoopCapitalCalls` (`coop-system.ts:296-334`): with insufficient cash and `deferrals < 3`, the due day shifts 7 days; at `deferrals >= 3`, `applyCoopCallDefault` runs. There is no registered defer tool; the agent cannot choose to defer while cash is available, and the fourth attempt is not a non-destructive rejection with a specific code — it applies the default write-down, standing hit and debt marker immediately.

- **Exact fix**: add a `defer_coop_call` tool bounded by `COOP_CALL_DEFERRAL_CAP` returning `DEFERRAL_CAP_REACHED` on a fourth call; alternatively emit that specific code with `enablingTool:'pay_coop_call'` from settlement rather than defaulting silently.
- **Positive regression**: three defers post no cash and three notices; a fourth returns `DEFERRAL_CAP_REACHED` with state unchanged.
- **Negative regression**: with sufficient cash the call posts once through the shared ledger path.

## COOP-04 [Medium] Call/deferral observability incomplete

`get_upcoming_obligations` includes `COOP_CAPITAL_CALL_KIND` items, and `get_coop_equity`/`observe.ts:2979` publish equity and `capitalCallCents`. But no status surface publishes the `coop_call_deferrals:<id>` counter or remaining deferrals, and `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2214-2316`) has no entry for `COOP_CAPITAL_CALL_DEFERRED` or `COOP_CALL_DEFAULT`, so `noticeEnablingTool` returns undefined for both. The default notice carries a `pay_coop_call` hint only in free text (`coop-system.ts:252-258`).

- **Exact fix**: add deferral count/remaining and `enablingTool` to the co-op observation view and to the deferral/default notices; register both codes in `NOTICE_TOOL_BY_CODE`.
- **Positive regression**: a due call discloses amount, due day, deferral count and `pay_coop_call`.
- **Negative regression**: a settled call discloses no stale enabling tool.

## COOP-05 [Low] Deferral pinned to day 365 can strand a call

When a call defers on day 359-365, `shiftedDay = Math.min(365, clock.day + 7)` (`coop-system.ts:307`) can equal 365 while `dueYearIndex` remains the original year. On the next year's day 1, `settleDueCoopCapitalCalls` filters on `(item.dueYearIndex ?? clock.yearIndex) === clock.yearIndex` (284), so the item is never due again and neither payment nor default occurs. The engine day-30 call reaches due day 44 and is not affected; the edge is reachable through the shadow scheduling path (COOP-02).

- **Exact fix**: when `clock.day + 7 > 365`, increment `dueYearIndex` and wrap `dueDay` via the shared year arithmetic instead of clamping to 365.
- **Positive regression**: a late-deferred call settles or defaults in the next crop year.
- **Negative regression**: a normal day-44 call is unaffected by the wrap.


## Resolved since the prior audit

- None: no prior deliverable existed at this path.
- Confirmed live and **not** findings: day-30 engine issue and day-44 settlement (`lending-night.ts:114-115`); integer-cent sizing via `capitalCallCents`/`COOP_CAPITAL_CALL_PCT` (`coop.ts:32,117-125`); unique engine id `COOPCALL-ENGINE-<year>`; once-only default key guard (`coop-system.ts:201-207`); equity write-down capped to the `coop_equity` ledger balance (212-230); debt key `coop_call_default_cents:<year>` (183-185); standing −10 via `adjustNeighbourStanding`/`adjustReputation` (261-272); ledger/equity parity invariant (`state/invariants.ts:207-219`).
- No runtime probe was executed; no dispatcher success is asserted.

- **Resolved:** Verified present: unique `COOPCALL-ENGINE-<year>` id, once-only default guard, capped equity write-down and ledger/equity parity. Evidence: **source-verified**.
- **Resolved:** `programs.ts#fsaElectionDayFor` and `reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` are the current program/standing authorities. Evidence: **source-verified**.


## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: COOP-01 shadow call posts cash immediately; COOP-02 can stack a second call id in one year. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
