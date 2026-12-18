# Stage 3 — Deferral

**Gate verdict: Partially functional** — deferral is accepted, bounded, persisted and rolls across years, but the primary co-op observation's next-enabling-tool disclosure is wrong for an outstanding call (F-01, High). Over-cap rejection itself is correct and specific.
Persona: seed `1`, `realism_v1`/standard/baseline, one share before day 30, 365-day horizon. All claims **source-verified**.

## Trace

| Field | Value |
|---|---|
| Public tool | `coop_capital_call` with `defer: true` (`registry/finance.ts`, order 36.2) — the only agent-facing deferral action |
| Handler | `registry/finance.ts#coop_capital_call` defer branch (lines 2268–2317) |
| Mutation | rewrites the call's `dueDay`/`dueYearIndex` by +7 absolute days; increments `programsState.funds['coop_call_deferrals:<callId>']`; returns `deferrals`, `cap`, `dueDay`, `dueYearIndex`, `enablingTool: 'coop_capital_call'` |
| Night caller | `settlementSweepsNight` → `coop-system.ts#settleDueCoopCapitalCalls` (line 116) also defers automatically when cash is short; `settleOverdueCoopCalls` (line 117) then defaults above the cap |
| Observation | notices `COOP_CAPITAL_CALL_DEFERRED` and `DEFERRAL_CAP_REACHED` map to `coop_capital_call` via `observe-alerts.ts#NOTICE_TOOL_BY_CODE`; `get_upcoming_obligations` publishes `coopDefaultExposure.deferrals`; `buildObservation` coop block instead says `schedule_coop_capital_call` (F-01) |
| Ledger effect | none — deferral shifts a due date only, no posting and no standing change |
| Exact source symbol | `coop.ts#COOP_CALL_DEFERRAL_CAP` (3), `#COOP_CALL_DEFERRALS_KEY_PREFIX`, `#coopCallDeferrals`; `coop-system.ts#settleDueCoopCapitalCalls`, `#settleOverdueCoopCalls` |
| Evidence class | source-verified |

## Complete trace

1. The call is issued day 30, due day 44 (`coop.ts#COOP_CAPITAL_CALL_NOTICE_DAYS = 14`; `coop-system.ts#coopCapitalCallTerms`). The agent may defer from the morning/afternoon/evening phase with `coop_capital_call defer:true`.
2. Handler finds the outstanding call (`kind === coop_capital_call`, `dueYearIndex <= current year`, `amountCents > 0`) or returns `NO_OUTSTANDING_CALL` with `enablingTool: schedule_coop_capital_call` (lines 2249–2266).
3. `deferrals = coopCallDeferrals(state, item.id)` reads `funds['coop_call_deferrals:<id>']`, floored and defaulted to 0 (`coop.ts` lines 203–209). If `deferrals >= COOP_CALL_DEFERRAL_CAP` (3), the handler returns `DEFERRAL_CAP_REACHED` with `callId`, `deferrals`, `cap`, `enablingTool`, **state unchanged** — a non-destructive fourth-attempt failure with a specific registered code (`tool-codes.ts` lines 658, 898). So exactly three deferrals are accepted.
4. Each accepted deferral shifts by absolute day: `shiftedAbsolute = (item.dueYearIndex) * 365 + (item.dueDay - 1) + 7`, `dueDay = shiftedAbsolute % 365 + 1`, `dueYearIndex = floor(shiftedAbsolute / 365)` (lines 2283–2288), so a day-365 call rolls into the next year rather than stranding. Day 44 → 51 → 58 → 65 for three defers.
5. The Night path `settleDueCoopCapitalCalls` mirrors this when cash is short (coop-system.ts lines 521–572): it shifts by the same absolute-day arithmetic, increments the same funds key, and posts a deduplicated `DEFERRAL_CAP_REACHED` notice at the cap or a `COOP_CAPITAL_CALL_DEFERRED` notice otherwise, both naming `coop_capital_call`.
6. `settleOverdueCoopCalls` filters calls with `coopCallDeferrals > COOP_CALL_DEFERRAL_CAP` (strictly greater than 3, i.e. the fourth due date) and defaults them (coop-system.ts lines 425–436). The prior "defaults seven days early" concern is resolved: with a published cap of three, the fourth due date (day 65 here) is the correct default moment; the count is incremented to 4 in the same pass as the default, then the item is removed. This is a cosmetic one-past-cap counter, not an extra deferral.
7. Observation gap: `buildObservation`'s coop block sets `preferredTool = 'schedule_coop_capital_call'` whenever `state.scheduled` contains a co-op call (observe.ts lines 4539–4548) and prerequisite "post the scheduled co-op capital call before its due day". The correct next action for an already-scheduled call is `coop_capital_call`; `schedule_coop_capital_call` would be refused with `CALL_ALREADY_SCHEDULED`. The notice/alerts path does map the deferral codes correctly, so the defect is in the primary observation surface, not in the alert surface.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Three deferrals maximum, fourth rejected non-destructively | source-verified | `registry/finance.ts` lines 2267–2282; `coop.ts#COOP_CALL_DEFERRAL_CAP` |
| Specific `DEFERRAL_CAP_REACHED` code registered | source-verified | `tool-codes.ts` lines 658, 898 |
| Deferal count persisted per call id and survive save/load | source-verified | `coop.ts#coopCallDeferrals`, `COOP_CALL_DEFERRALS_KEY_PREFIX`; `coop-system.ts` line 564 |
| Rolls into next year | source-verified | absolute-day arithmetic at `registry/finance.ts` lines 2283–2288 and `coop-system.ts` lines 522–524 |
| Default only above cap, on fourth due date | source-verified | `coop-system.ts#settleOverdueCoopCalls` line 429 |
| Correct deferral enabling tool in notices | source-verified | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` lines 4453, 4455 |
| Wrong enabling tool in coop observation | source-verified | `observe.ts#buildObservation` lines 4542–4548 (F-01) |

## Notes

Deferrals post no ledger entry, so cash, equity and standing are untouched until payment or default; the economic consequence is realized only at those stages.
