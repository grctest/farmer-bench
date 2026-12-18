# Stage 4 — Capital calls, schedules and capacity

Persona/seed: co-op representative, `farmbench-audit-coop-01`, `standard`, default opening farm, 365-day/4-phase horizon. Method: source-only; no runtime probe.

## Requirement

Verify `capitalCallCents` computes a real obligation the agent must answer, with a due date and a consequence for missing it; calls are observable; a missed call reduces equity/standing; co-op capacity to accept grain is bounded by published limits.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass (structure) | source-verified |
| Effective | Pass | source-verified |
| Observable and recoverable | Pass | source-verified |
| Settled and durable | Pass (structure) | source-verified |
| Repeatable and economical | Partial | source-verified (COOP-M3, COOP-L3) |

## End-to-end trace

- **Public tool/action and schema.** `coop_capital_call` (order 36.2, `phase: 'M/A/E'`, declared schema via `schemaWithExtraArgs`: `callPct`, `call`, `dueDay`, `dueYearIndex`, `defer`); `schedule_coop_capital_call` (36.25, same declared extra args); `pay_coop_call` (36.35); `get_coop_equity` (36); `get_upcoming_obligations` (payable wall).
- **Registration and availability predicate.** `src/farmbench/tools/registry/finance.ts#financeToolEntries`; each registered once, no `available`/`prerequisite`/placeholder.
- **Handler.** `coopCapitalCallTerms(state)` derives `amountCents = capitalCallCents(equity, COOP_CAPITAL_CALL_PCT=0.1)`, `dueDay = clock.day + COOP_CAPITAL_CALL_NOTICE_DAYS(14)` wrapped to 365, `dueYearIndex` rolled. `coop_capital_call` finds a scheduled `coop_capital_call` item, defers 7 days on `defer:true` (bounded by `COOP_CALL_DEFERRAL_CAP=3`, persisted `coop_call_deferrals:<id>`), or posts `coop_equity` debit / `cash` credit and removes the item. Caller call/date args are `ignoredArgs`. `schedule_coop_capital_call` uses the one authoritative id `COOPCALL-ENGINE-<year>`, refuses `CALL_ALREADY_SCHEDULED`.
- **Engine mutation.** `src/farmbench/engine/coop.ts#capitalCallCents` (rounds `equity × callPct`, finite/bounded); `coop-system.ts#scheduleEngineCoopCapitalCall` (day 30 producer, year-key guard), `#settleDueCoopCapitalCalls` (debit equity, credit cash, increment `equityCents`/`capitalCallCents`, notice), `#settleOverdueCoopCalls` → `#applyCoopCallDefault` after 3 deferrals (write-down `COOP_CALL_DEFAULT_EQUITY_PCT=0.05` of equity, −10 neighbour + −10 `coopContract` reputation, payable marker, `COOP_CALL_DEFAULT` notice with `pay_coop_call`).
- **Scheduler/Night caller.** `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` lines 115–119 in fixed order; `scheduleEngineCoopFailure`/`writeDownCoopFailure` escalate a defaulted call into a year-end failure (−15 standing, equity zeroed).
- **Persisted state and invariants.** `state.scheduled` items, `programsState.funds[coop_call_deferrals:*]`, `programsState.funds[coop_call_default_cents]` and `coop_call_payable_cents:*`, `programsState.applications` markers; `assertCoopState` validates debt markers, payable ids and `coop_equity` ledger equality.
- **Observation/alert.** `get_upcoming_obligations`, `get_coop_equity`; `observe.ts#buildObservation` `coop.capitalCallCents`, `enablingTool` (`pay_coop_call`/`schedule_coop_capital_call`) and `prerequisite`; `observe-alerts.ts` maps `COOP_CALL_DEFAULT`/`COOP_CAPITAL_CALL_DEFERRED`/`DEFERRAL_CAP_REACHED` to enabling tools.
- **Ledger/NAV settlement.** Paid call raises `coop_equity` asset and `coop.equityCents` (NAV haircut); default writes `losses`/`coop_equity` and `accounts_payable`; `pay_coop_call` restores equity and clears the restorable debt.
- **Exact source symbols.** `coop.ts#capitalCallCents`, `#COOP_CAPITAL_CALL_PCT`, `#COOP_CAPITAL_CALL_ISSUE_DAY`, `#COOP_CAPITAL_CALL_NOTICE_DAYS`, `#COOP_CALL_DEFERRAL_CAP`, `#coopCallDeferrals`; `coop-system.ts#coopCapitalCallTerms`, `#scheduleEngineCoopCapitalCall`, `#settleDueCoopCapitalCalls`, `#settleOverdueCoopCalls`, `#applyCoopCallDefault`; `finance.ts#coop_capital_call`, `#schedule_coop_capital_call`, `#pay_coop_call`.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| `capitalCallCents` real bounded obligation | source-verified | `coop.ts#capitalCallCents`; `COOP_CAPITAL_CALL_PCT = 0.1` | Confirmed |
| Due date published and persisted | source-verified | `coopCapitalCallTerms` 14-day notice, year wrap; scheduled item | Confirmed |
| Consequence for missing | source-verified | deferral cap 3 → `#applyCoopCallDefault` write-down + standing/reputation + payable + notice | Confirmed |
| Calls observable | source-verified | `get_coop_equity`, `get_upcoming_obligations`, observation, notices | Confirmed |
| Missed call reduces equity/standing | source-verified | `applyCoopCallDefault` equity −5%, neighbour/reputation −10 | Confirmed |
| Capacity bounded by published limits | source-verified + committed-artifact | deliver 4,000 (`markets.json`) vs receiving 6,000 (`receiving.json`) | Confirmed but inconsistent (COOP-M3) |
| Cap notice still actionable after same Night's default | source-verified | `DEFERRAL_CAP_REACHED → coop_capital_call` then `COOP_CALL_DEFAULT → pay_coop_call` | Refuted (COOP-L3) |

## Findings

- COOP-M3 (Medium) — two published daily capacities for `coop_contract`.
- COOP-L3 (Low) — stale cap-reached enabling tool after default.
- Resolved: COOP-M5 — defaulted-call debt remains payable across the year boundary (see findings-and-fixes.md).

## Verdict

**Partially functional.** Calls, deferrals, defaults, write-downs and equity effects are fully wired and persistent; capacity publication is inconsistent and one enabling hint is stale.
