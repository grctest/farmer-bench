# Stage 2 — Co-op

**Audit header:** seed 1 (not executed), ruleset `realism_v1`, opening `standard`,
horizon 365 days. Evidence class: **source-verified** only. Runtime probe: not
performed.

## Scope

`join_coop`, `coop_capital_call` / `schedule_coop_capital_call`,
`record_coop_failure`, and `leave_coop`; verify membership shares, cash/equity
postings, payable scheduling, Night settlement, patronage split, failure
write-down, and NAV haircut.

## Evidence matrix

| Loop step | Tool / action | Schema & availability | Handler → engine | Night caller | Persisted state / invariants | Ledger / NAV | Observation / alerts | Exact source | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Join membership | `join_coop` (phase `M/A/E`) | generated; `shares` integer > 0 else `VALIDATION_ERROR` | checks rejoin cooldown (`COOP_REJOIN_COOLDOWN_DAYS` 30), cash ≥ `membershipShareCents`, refuses `ALREADY_MEMBER` | none (instant) | `extendedSystems.coop.equityCents`, `membershipShares`, `leftYearIndex/leftDay`; `assertCoopState` ledger parity | `coop_equity` debit / `cash` credit (100,000c/share) | `get_coop_equity`, `get_coop_status`, observation `coop` | `finance.ts` entry; `coop.ts#membershipShareCents` | source-verified |
| Capital call schedule | `schedule_coop_capital_call` (M/A/E) | generated; ignores caller `callPct`/`call`/`dueDay`/`dueYearIndex` (validated then echoed) | `coopCapitalCallTerms` (10% of equity, `COOP_CAPITAL_CALL_NOTICE_DAYS` 14); one `COOPCALL-ENGINE-<year>` id per year | — | `state.scheduled` item kind `coop_capital_call`; `CALL_ALREADY_SCHEDULED` guard | none until settle | `get_upcoming_obligations` includes it; observation `coop.prerequisite` | `finance.ts` entry; `coop-system.ts#coopCapitalCallTerms` | source-verified |
| Engine call issue | Night producer | — | `scheduleEngineCoopCapitalCall` on day ≥ `COOP_CAPITAL_CALL_ISSUE_DAY` 30, year key `coop_call_scheduled:<year>` | `finance/lending-night.ts#settlementSweepsNight` | one call per year; id shared with tool | none until settle | `NOTICE` not emitted on issue | `coop-system.ts#scheduleEngineCoopCapitalCall` | source-verified |
| Capital call settlement | `coop_capital_call` (M/A/E) | generated + `defer` extra; ignores caller size/date args, echoes | finds first scheduled call (`dueYearIndex <= current`) — **L-03** allows early pay; `defer:true` shifts 7 days bounded by `COOP_CALL_DEFERRAL_CAP` 3; `INSUFFICIENT_FUNDS` otherwise | `coop-system.ts#settleDueCoopCapitalCalls` (auto-settles due calls; defers when cash short; emits `COOP_CAPITAL_CALL` / `COOP_CAPITAL_CALL_DEFERRED` / `DEFERRAL_CAP_REACHED`) | `state.scheduled` removed; `coop.equityCents` and `capitalCallCents` increment; ledger parity invariant | `coop_equity` debit / `cash` credit | `pay_coop_call` enabling on default notices; observation `coop` | `finance.ts` entry; `coop-system.ts#settleDueCoopCapitalCalls` | source-verified |
| Call default | Night sweep | — | `settleOverdueCoopCalls` after deferral cap and due date; `applyCoopCallDefault`: 5% equity write-down, 10 standing penalty, `coop_call_default:<year>:<id>` marker, payable leg | `finance/lending-night.ts#settlementSweepsNight` | `extendedSystems.coop.equityCents` reduced; `programsState.funds.coop_call_default_cents`; default/payable markers; `assertCoopState` markers/balances | `losses` debit / `coop_equity` credit; unpaid leg `losses` debit / `accounts_payable` credit | `COOP_CALL_DEFAULT` notice, `enablingTool pay_coop_call`; `get_coop_status` | `coop-system.ts#applyCoopCallDefault` | source-verified |
| Default recovery | `pay_coop_call` (M/A/E) | generated | pays `outstandingCoopCallDebtCents` (restorable leg) from cash; `settleDefaultedCoopCallPayables` clears payable once debt 0 | same Night sweep | `coop_call_default_cents` zeroed; payable marker cleared | `coop_equity` debit / `cash` credit; then `accounts_payable` debit / `losses` credit | `NO_DEFAULT` / `INSUFFICIENT_FUNDS` details | `finance.ts` entry; `coop-system.ts#settleDefaultedCoopCallPayables` | source-verified |
| Failure | `record_coop_failure` (M/A/E) | generated; `yearIndex` must equal current | writes `coop_failure:<year>`; Night `writeDownCoopFailure` writes ledger/equity to zero, clears calls, sets `failedYearIndex` and shares 0; `COOP_FAILURE_STANDING_PENALTY` 15 | `finance/lending-night.ts#settlementSweepsNight` (also engine schedules after a defaulted call on day 365) | `extendedSystems.coop.equityCents = 0`, `membershipShares = 0`, `failedYearIndex`; `coop_failure_written:<year>` guard; `assertCoopState` | `losses` debit / `coop_equity` credit (whole ledger balance) | `COOP_FAILURE` notice with exposure + advisory member loss; `enablingTool join_coop` | `finance.ts` entry; `coop-system.ts#writeDownCoopFailure` | source-verified |
| Patronage | `deliver_to_coop` (M/A/E) then `patronageNight` (day 365) | generated; `bushels` ≤ lot | `deliver_to_coop` records `deliveredBushels` only (no delivery-time patronage); `patronageNight` pays once per year on delivered − patronized | `finance-system.ts#createFinanceSystem` on day 365 (before tax audit so cash is income) | `deliveredBushels`, `patronizedBushels`, `lastPatronageYearIndex`, `cashPatronageCents`, `equityCents`; `assertCoopState` checks patronized ≤ delivered and one notice per year | cash & allocated equity each debit/credit `coop_patronage`; `PATRONAGE_CASH_PCT` 0.5 | `COOP_PATRONAGE` notice; observation `patronageDueCents` / `patronageOnDeliveredCents` | `transfers-night.ts#patronageNight`; `community.ts` `deliver_to_coop` | source-verified |
| Leave | `leave_coop` (M/A/E) | generated | `coopDeparture` forfeits all allocated equity; 5 standing penalty; sets `membershipShares 0`, `leftYearIndex/leftDay` | none | `extendedSystems.coop`; `assertCoopState` ledger parity | `losses` debit / `coop_equity` credit | `get_coop_equity` reports cooldown days | `finance.ts` entry; `coop.ts#coopDeparture` | source-verified |
| NAV | — | — | — | — | — | `scoring.ts` coop bucket uses `coopEquityValueCents` (15% haircut) in both bases (`FORCED_LIQUIDATION_HAIRCUTS.coop = 1` because the haircut is already in the pricer) | `get_nav_breakdown` / observation | `scoring.ts#computeDetailedNav`, `FORCED_LIQUIDATION_HAIRCUTS` | source-verified |

## Findings relevant to this stage

- **M-02 (Medium):** `deliver_to_coop`, `coop_capital_call`,
  `schedule_coop_capital_call` and `patronageNight` gate on the `coop` record
  existing, not `coopMembershipActive`; a departed/failed member keeps co-op
  economics, and `leave_coop` leaves scheduled calls behind.
- **L-03 (Low):** `schedule_coop_capital_call` ignores the day-30 issue gate and
  can re-schedule after an annual default.
- `coopMembershipActive` is the intended single gate and is currently used only
  by `join_coop`.

## Gate verdict (this pass)

- Exposed: pass (all tools exact, no shadow entries).
- Reachable: pass for an active member; **departure/failure gating is partial
  (M-02)**.
- Executed: handler and Night wiring resolve; `settleDueCoopCapitalCalls`,
  `settleOverdueCoopCalls`, `writeDownCoopFailure` and `patronageNight` have live
  callers.
- Effective: cash/equity postings and `assertCoopState` reconcile.
- Observable: pass (`get_coop_equity`, `get_coop_status`, observation `coop`,
  `COOP_*` notices, upcoming obligations).
- Settled/durable: once-per-year once-keys; NAV carries the haircut; but the
  membership gate defect and the M-02/L-03 paths prevent a clean "fully
  functional" call.
- Repeatable/economical: not runtime-probed.
- **Stage status: partially functional (source-verified).**
